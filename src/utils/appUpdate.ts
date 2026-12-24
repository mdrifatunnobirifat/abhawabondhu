export interface RemoteVersionInfo {
  version: string;
  buildNumber: number;
  commit: string;
  message?: string;
  apkUrl: string;
  publishedAt?: string;
}

export const CURRENT_APP_VERSION: string =
  import.meta.env.VITE_APP_VERSION || '1.0.0';

export const CURRENT_BUILD_NUMBER: number = Number(
  import.meta.env.VITE_APP_BUILD_NUMBER || 0
);

export const CURRENT_COMMIT_SHA: string = (
  import.meta.env.VITE_APP_COMMIT || 'local'
).slice(0, 7);

export const UPDATE_METADATA_URL =
  'https://github.com/mdrifatunnobirifat/abhawabondhu/releases/download/latest/version.json';

export const DIRECT_APK_URL =
  'https://github.com/mdrifatunnobirifat/abhawabondhu/releases/download/latest/app-debug.apk';

/**
 * Pure helper to determine if a remote build from GitHub Releases is newer
 * than the currently installed build.
 */
export function isUpdateAvailable(
  remote: Pick<RemoteVersionInfo, 'buildNumber' | 'commit'>,
  currentBuildNumber: number = CURRENT_BUILD_NUMBER,
  currentCommit: string = CURRENT_COMMIT_SHA
): boolean {
  if (!remote || !Number.isFinite(remote.buildNumber) || remote.buildNumber <= 0) {
    return false;
  }
  if (currentBuildNumber <= 0) {
    // Dev/local build without injected build number: never spam false updates unless comparing commits
    return false;
  }
  if (remote.buildNumber > currentBuildNumber) {
    return true;
  }
  if (
    remote.buildNumber === currentBuildNumber &&
    remote.commit &&
    currentCommit &&
    currentCommit !== 'local' &&
    remote.commit.slice(0, 7) !== currentCommit.slice(0, 7)
  ) {
    return true;
  }
  return false;
}

export async function checkForAppUpdate(): Promise<RemoteVersionInfo | null> {
  try {
    const res = await fetch(`${UPDATE_METADATA_URL}?t=${Date.now()}`, {
      cache: 'no-store'
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<RemoteVersionInfo>;
    if (!data || typeof data.buildNumber !== 'number' || !data.version) {
      return null;
    }
    return {
      version: data.version,
      buildNumber: data.buildNumber,
      commit: data.commit ?? '',
      message: data.message,
      apkUrl: data.apkUrl || DIRECT_APK_URL,
      publishedAt: data.publishedAt
    };
  } catch {
    return null;
  }
}
