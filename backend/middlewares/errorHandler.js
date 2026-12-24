import multer from "multer";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const notFound = (req, res) => {
  res.status(404).json({ message: "Route not found" });
};

// Saare errors yahin aate hain. Sirf jaane-pehchane errors ka message client ko jata hai,
// baaki server pe log hote hain taaki internal details leak na ho.
// Express 4 arguments se hi error handler pehchanta hai, isliye _next zaroori hai.
export const errorHandler = (err, req, res, _next) => {
  if (err instanceof multer.MulterError) {
    const tooLarge = err.code === "LIMIT_FILE_SIZE";
    return res
      .status(tooLarge ? 413 : 400)
      .json({ message: tooLarge ? "File is too large" : "Invalid file upload" });
  }

  if (err.name === "CastError") return res.status(400).json({ message: "Invalid id" });

  // Mongo unique index: do register requests ek saath aayein tab bhi duplicate email nahi banta
  if (err.code === 11000) return res.status(400).json({ message: "User Already Exist" });

  const status = err.status || 500;
  if (status >= 500) {
    console.error(err);
    return res.status(500).json({ message: "Something went wrong" });
  }

  res.status(status).json({ message: err.message });
};
