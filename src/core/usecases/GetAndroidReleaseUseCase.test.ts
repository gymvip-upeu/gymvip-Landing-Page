import { describe, it } from 'node:test';
import assert from 'node:assert';
import { GetAndroidReleaseUseCase } from './GetAndroidReleaseUseCase.js';
import type { IReleaseRepository } from '../ports/IReleaseRepository.js';
import type { ReleaseInfo } from '../models/ReleaseInfo.js';
import { OFFICIAL_RELEASE_METADATA } from '../models/ReleaseInfo.js';

describe('GetAndroidReleaseUseCase', () => {
  it('returns release metadata with SHA-256 and apk size', async () => {
    const mockRepo: IReleaseRepository = {
      async getLatestRelease(): Promise<ReleaseInfo> {
        return {
          ...OFFICIAL_RELEASE_METADATA,
          downloadUrl: 'https://example.com/release.apk',
          isAvailable: true,
          availabilityStatus: 'AVAILABLE',
          statusMessage: 'Listo para descargar'
        };
      }
    };

    const useCase = new GetAndroidReleaseUseCase(mockRepo);
    const release = await useCase.execute();

    assert.strictEqual(release.version, '1.1.18');
    assert.strictEqual(release.releaseTag, 'v1.1.18-build20');
    assert.strictEqual(release.sha256, 'A28A051FEEB205DCE577B3FC76EE8661546220A80CF8692CDCDA006FBBE671EB');
    assert.strictEqual(release.apkName, 'GYM_VIP_1.1.18_build20.apk');
    assert.strictEqual(release.apkSizeBytes, 36831893);
    assert.match(release.instructions.join(' '), /actualizar.*sin desinstalar/i);
    assert.doesNotMatch(release.instructions.join(' '), /desinstálala primero|borra.*datos/i);
    assert.strictEqual(release.isAvailable, true);
  });
});
