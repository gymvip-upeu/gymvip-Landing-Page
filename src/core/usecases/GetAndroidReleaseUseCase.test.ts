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

    assert.strictEqual(release.version, '1.1.17');
    assert.strictEqual(release.releaseTag, 'v1.1.17-build19');
    assert.strictEqual(release.sha256, '30B1D99AB1AE67C05CB826C4B2D888ED90F698A279B7FFD52C08E319D545C8C0');
    assert.strictEqual(release.apkName, 'GYM_VIP_1.1.17_build19.apk');
    assert.strictEqual(release.apkSizeBytes, 36756288);
    assert.match(release.instructions.join(' '), /actualizar.*sin desinstalar/i);
    assert.doesNotMatch(release.instructions.join(' '), /desinstálala primero|borra.*datos/i);
    assert.strictEqual(release.isAvailable, true);
  });
});
