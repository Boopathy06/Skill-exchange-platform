const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { cloudinary, isCloudinaryConfigured } = require("../config/cloudinary");

const UPLOADS_DIR = path.join(__dirname, "..", "uploads");

const ensureUploadsDir = () => {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
};

const uploadBuffer = async (file, folder = "skillbridge", req = null) => {
  if (isCloudinaryConfigured()) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: "image",
          transformation: [{ quality: "auto", fetch_format: "auto" }],
        },
        (error, result) => {
          if (error) return reject(error);
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
          });
        }
      );
      stream.end(file.buffer);
    });
  }

  // Safe local development fallback when Cloudinary credentials are not configured
  ensureUploadsDir();
  const safeExt = path.extname(file.originalname || ".png").toLowerCase().replace(/[^.a-z0-9]/g, "") || ".png";
  const fileName = `${folder.replace(/[^a-z0-9_-]/gi, "_")}-${Date.now()}-${crypto.randomBytes(6).toString("hex")}${safeExt}`;
  const fullPath = path.join(UPLOADS_DIR, fileName);
  await fs.promises.writeFile(fullPath, file.buffer);

  const baseUrl = req
    ? `${req.protocol}://${req.get("host")}`
    : `http://localhost:${process.env.PORT || 5000}`;

  return {
    url: `${baseUrl}/uploads/${fileName}`,
    publicId: `local:${fileName}`,
  };
};

const deleteUploadedFile = async (publicId) => {
  if (!publicId) return;
  try {
    if (publicId.startsWith("local:")) {
      const fileName = publicId.slice(6);
      const safePath = path.join(UPLOADS_DIR, path.basename(fileName));
      if (fs.existsSync(safePath)) {
        await fs.promises.unlink(safePath);
      }
      return;
    }
    if (isCloudinaryConfigured()) {
      await cloudinary.uploader.destroy(publicId);
    }
  } catch (error) {
    console.error("Failed to remove old uploaded file:", error.message);
  }
};

module.exports = { uploadBuffer, deleteUploadedFile, UPLOADS_DIR };

