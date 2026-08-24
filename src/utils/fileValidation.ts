export const SUPPORTED_EXTENSIONS = ['.mp4', '.avi', '.mov', '.mkv', '.wmv', '.mpeg', '.mpg', '.m4v', '.webm', '.flv', '.3gp', '.ts'];
export const MAX_FILE_SIZE = 1024 * 1024 * 1024; // 1 GB in bytes

export const isSupportedVideo = (filename: string): boolean => {
  const ext = '.' + filename.split('.').pop()?.toLowerCase();
  return SUPPORTED_EXTENSIONS.includes(ext);
};

/**
 * Recursively extracts File objects from a DataTransfer object, including
 * files inside dropped directories (works in Chrome, Edge, and Electron).
 */
export async function getFilesFromDataTransfer(dataTransfer: DataTransfer): Promise<File[]> {
  const items = dataTransfer.items;
  if (!items || items.length === 0) {
    return Array.from(dataTransfer.files);
  }

  const entries: unknown[] = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.kind === 'file') {
      const entry = typeof item.webkitGetAsEntry === 'function' ? item.webkitGetAsEntry() : null;
      if (entry) {
        entries.push(entry);
      } else {
        const file = item.getAsFile();
        if (file) entries.push(file);
      }
    }
  }

  if (entries.length === 0) {
    return Array.from(dataTransfer.files);
  }

  const files: File[] = [];

  // Helper to traverse File, FileEntry, or DirectoryEntry
  async function traverse(entryOrFile: unknown): Promise<void> {
    if (typeof File !== 'undefined' && entryOrFile instanceof File) {
      files.push(entryOrFile);
      return;
    }
    const entry = entryOrFile as {
      isFile?: boolean;
      isDirectory?: boolean;
      file?: (success: (f: File) => void, error: () => void) => void;
      createReader?: () => { readEntries: (success: (entries: unknown[]) => void, error: () => void) => void };
    };

    if (entry.isFile && typeof entry.file === 'function') {
      await new Promise<void>((resolve) => {
        entry.file!(
          (file: File) => {
            files.push(file);
            resolve();
          },
          () => resolve()
        );
      });
    } else if (entry.isDirectory && typeof entry.createReader === 'function') {
      const reader = entry.createReader();
      const readAllEntries = (): Promise<unknown[]> => {
        return new Promise((resolve) => {
          const dirEntries: unknown[] = [];
          const readBatch = () => {
            reader.readEntries(
              (batch: unknown[]) => {
                if (!batch || batch.length === 0) {
                  resolve(dirEntries);
                } else {
                  dirEntries.push(...batch);
                  readBatch();
                }
              },
              () => resolve(dirEntries)
            );
          };
          readBatch();
        });
      };
      const childEntries = await readAllEntries();
      for (const child of childEntries) {
        await traverse(child);
      }
    }
  }

  for (const entry of entries) {
    await traverse(entry);
  }

  return files;
}

export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export const getAsciiProgressBar = (percent: number): string => {
  const totalBlocks = 12;
  const filledBlocks = Math.round((percent / 100) * totalBlocks);
  const emptyBlocks = totalBlocks - filledBlocks;
  return '█'.repeat(filledBlocks) + '░'.repeat(emptyBlocks);
};
