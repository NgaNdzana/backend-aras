import { Router } from 'express';
import { FichierController } from '../controllers/fichier.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { uploadGeneric } from '../middlewares/upload.middleware';

const router = Router();

router.use(authenticate);

router.post('/upload', uploadGeneric.single('file'), FichierController.upload);
router.get('/:id', FichierController.getInfo);
router.get('/:id/download', FichierController.download);
router.delete('/:id', FichierController.delete);

export default router;
