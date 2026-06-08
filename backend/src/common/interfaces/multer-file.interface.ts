/**
 * Multer file interface — mirrors Express.Multer.File without the
 * global namespace dependency that breaks with multer v2 + NestJS.
 */
export interface MulterFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
  destination?: string;
  filename?: string;
  path?: string;
}
