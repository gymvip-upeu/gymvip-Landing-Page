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
  version: '1.1.15',
  releaseTag: 'v1.1.15-build17',
  releaseDate: '2 de diciembre de 2026',
  minAndroid: 'Android 7.0 (Nougat, API 24) o superior',
  apkName: 'GYM_VIP_1.1.15_build17.apk',
  apkSizeBytes: 36723721,
  apkSizeFormatted: '35.0 MiB',
  sha256: '21E0C0AB64C24B267597D95BFAA5ABBB11B396A8988250ABE6E5BBE86E06745D',
  signatureScheme: 'APK Signature Scheme v2 & v3 (Firma Oficial CN=GYM VIP Mobile)',
  backendUrl: 'https://gymvip-api-pilot.salmonwave-b60d55e2.westus.azurecontainerapps.io',
  instructions: [
    'Descarga el archivo APK oficial en tu dispositivo Android.',
    'Si tu navegador muestra la advertencia de seguridad de Android sobre "fuentes desconocidas", selecciona "Configuración" y activa "Permitir desde esta fuente".',
    'Abre el archivo descargado y presiona "Instalar". (Si tenías una versión debug previa de prueba, desinstálala primero debido al cambio al certificado oficial de producción).',
    'Abre GYM VIP e inicia sesión con tu cuenta. También puedes explorar los gimnasios publicados sin iniciar sesión.'
  ]
};
