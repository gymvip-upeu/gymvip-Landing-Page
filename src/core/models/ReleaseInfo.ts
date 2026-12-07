export interface ReleaseInfo {
  version: string;
  releaseTag: string;
  releaseDate: string;
  minAndroid: string;
  apkName: string;
  apkSizeBytes: number;
  apkSizeFormatted: string;
  sha256: string;
  signatureScheme: string;
  backendUrl: string;
  downloadUrl: string;
  isAvailable: boolean;
  availabilityStatus: 'AVAILABLE' | 'COMING_SOON';
  statusMessage: string;
  instructions: string[];
}

export const OFFICIAL_RELEASE_METADATA: Omit<ReleaseInfo, 'downloadUrl' | 'isAvailable' | 'availabilityStatus' | 'statusMessage'> = {
  version: '1.1.18',
  releaseTag: 'v1.1.18-build20',
  releaseDate: '7 de diciembre de 2026',
  minAndroid: 'Android 7.0 (Nougat, API 24) o superior',
  apkName: 'GYM_VIP_1.1.18_build20.apk',
  apkSizeBytes: 36831893,
  apkSizeFormatted: '35.1 MiB',
  sha256: 'A28A051FEEB205DCE577B3FC76EE8661546220A80CF8692CDCDA006FBBE671EB',
  signatureScheme: 'APK Signature Scheme v2 & v3 (Firma Oficial CN=GYM VIP Mobile)',
  backendUrl: 'https://gymvip-api-pilot.salmonwave-b60d55e2.westus.azurecontainerapps.io',
  instructions: [
    'Descarga el archivo APK oficial en tu dispositivo Android.',
    'Si tu navegador muestra la advertencia de seguridad de Android sobre "fuentes desconocidas", selecciona "Configuración" y activa "Permitir desde esta fuente".',
    'Si ya tienes la versión oficial, abre el archivo descargado y elige actualizar sin desinstalar para conservar tus datos e historial local. Para una primera instalación, presiona "Instalar".',
    'Si Android rechaza la actualización por un conflicto de firma, conserva la app instalada y solicita ayuda al soporte del gimnasio antes de hacer cambios.',
    'Abre GYM VIP e inicia sesión con tu cuenta. También puedes explorar los gimnasios publicados sin iniciar sesión.'
  ]
};
