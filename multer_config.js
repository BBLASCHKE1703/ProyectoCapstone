import multer from "multer";
import path, { dirname } from "path";

export function multer_disck_config(uploadDir, filename){
  const storage = multer.diskStorage({
    destination: function (_, s, cb) {
      cb(null, uploadDir);
    },
    filename: function (_, file, cb) {
      const uniqueSuffix = filename;
      const ext = path.extname(file.originalname);
      cb(null, file.fieldname + "-" + uniqueSuffix + ext);
    },
  });

  return multer({ storage });
}

