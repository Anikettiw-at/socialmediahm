// Async handler ke errors ko central errorHandler tak pahunchata hai
const TryCatch = (handler) => async (req, res, next) => {
  try {
    await handler(req, res, next);
  } catch (error) {
    next(error);
  }
};

export default TryCatch;
