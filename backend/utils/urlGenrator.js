// Cloudinary base64 data URL leta hai
const getDataUrl = (file) => ({
  content: `data:${file.mimetype};base64,${file.buffer.toString("base64")}`,
});

export default getDataUrl;
