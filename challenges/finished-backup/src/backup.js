/** Uploads every file and says how it went. */
export async function backUp(files, cloud) {
  const uploaded = [];

  try {
    files.forEach(async (file) => {
      await cloud.upload(file);
      uploaded.push(file.name);
    });
    return { ok: true, message: `${files.length} files backed up` };
  } catch (error) {
    return { ok: false, message: `Backup failed: ${error.message}` };
  }
}
