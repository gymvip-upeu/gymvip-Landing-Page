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
  version: '1.1.16',
  releaseTag: 'v1.1.16-build18',
  releaseDate: '2 de diciembre de 2026',
  minAndroid: 'Android 7.0 (Nougat, API 24) o superior',
  apkName: 'GYM_VIP_1.1.16_build18.apk',
  apkSizeBytes: 36739478,
  apkSizeFormatted: '35.0 MiB',
  sha256: '6CBD2160D0C89587F9482D4BA1BE2A8AFE479F623292D16C6DF050DB63FFCEC4',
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
