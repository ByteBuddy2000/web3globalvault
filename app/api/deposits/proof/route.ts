import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import mongoose from "mongoose";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import { uploadFileToGridFS } from "@/lib/gridfs";

const MAX_PROOF_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);

function matchesFileSignature(type: string, bytes: Buffer) {
  if (type === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/png") return bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (type === "image/webp") return bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  if (type === "application/pdf") return bytes.toString("ascii", 0, 5) === "%PDF-";
  return false;
}

export async function POST(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.email) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    await connectDB();
    const user = await User.findOne({ email: token.email }).select("_id");
    if (!user) return NextResponse.json({ message: "User not found" }, { status: 404 });

    const form = await req.formData();
    const file = form.get("proof");
    if (!(file instanceof File) || !ALLOWED_TYPES.has(file.type) || file.size <= 0 || file.size > MAX_PROOF_BYTES) {
      return NextResponse.json({ message: "Upload a JPG, PNG, WebP, or PDF no larger than 5 MB" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!matchesFileSignature(file.type, buffer)) {
      return NextResponse.json({ message: "File content does not match its declared type" }, { status: 400 });
    }

    const id = await uploadFileToGridFS(buffer, `payment_proof_${user._id}_${Date.now()}`, {
      ownerId: String(user._id),
      type: "payment_proof",
      contentType: file.type,
      originalFilename: file.name.slice(0, 160),
    });

    return NextResponse.json({ fileId: String(id) }, { status: 201 });
  } catch (error) {
    console.error("Payment proof upload error:", error instanceof Error ? error.message : error);
    return NextResponse.json({ message: "Proof upload failed" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.email) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const fileId = new URL(req.url).searchParams.get("fileId");
    if (!fileId || !mongoose.isValidObjectId(fileId)) {
      return NextResponse.json({ message: "Invalid file ID" }, { status: 400 });
    }

    await connectDB();
    const user = await User.findOne({ email: token.email }).select("_id role");
    if (!user) return NextResponse.json({ message: "User not found" }, { status: 404 });

    const gridfs = (await import("@/lib/gridfs")).getGridFS();
    const [file] = await gridfs.find({ _id: new mongoose.Types.ObjectId(fileId) }).toArray();
    if (!file || file.metadata?.type !== "payment_proof" ||
      (file.metadata.ownerId !== String(user._id) && user.role !== "admin")) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    const chunks: Buffer[] = [];
    const stream = gridfs.openDownloadStream(file._id);
    for await (const chunk of stream) chunks.push(Buffer.from(chunk));
    return new NextResponse(new Uint8Array(Buffer.concat(chunks)), {
      headers: {
        "Content-Type": ALLOWED_TYPES.has(file.metadata.contentType) ? file.metadata.contentType : "application/octet-stream",
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Payment proof read error:", error instanceof Error ? error.message : error);
    return NextResponse.json({ message: "Proof could not be loaded" }, { status: 500 });
  }
}