import { File, Paths } from 'expo-file-system';
import { startActivityAsync } from 'expo-intent-launcher';

import { APK_FILE, APK_MIME } from '@/constants/updates';

// Android's Intent.FLAG_GRANT_READ_URI_PERMISSION: lets the installer read our file.
const GRANT_READ_URI_PERMISSION = 1;

// Downloads the APK into the cache folder, reporting 0..1 as it goes, and returns the
// content:// address the installer can read. A file left by an earlier try is removed
// first. Rejects when the download fails.
export async function downloadApk(url: string, onProgress: (fraction: number) => void): Promise<string> {
  const file = new File(Paths.cache, APK_FILE);
  if (file.exists) file.delete();
  const task = File.createDownloadTask(url, file, {
    onProgress: ({ bytesWritten, totalBytes }) => {
      if (totalBytes > 0) onProgress(bytesWritten / totalBytes);
    },
  });
  const done = await task.downloadAsync();
  if (!done) throw new Error('The download did not finish');
  return done.contentUri;
}

// Opens Android's installer on the downloaded file; Android asks the user to confirm.
export async function openInstaller(contentUri: string): Promise<void> {
  await startActivityAsync('android.intent.action.VIEW', {
    data: contentUri,
    type: APK_MIME,
    flags: GRANT_READ_URI_PERMISSION,
  });
}
