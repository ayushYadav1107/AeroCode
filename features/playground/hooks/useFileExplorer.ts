import { create } from "zustand";
import { toast } from "sonner";
import type { WebContainer } from "@webcontainer/api";

import type { OpenFile, TemplateFile, TemplateFolder } from "../types";
import {
  assertNameAvailable,
  fileName,
  findFolder,
  joinPath,
  writeContents,
} from "../libs";

/** Where a change to the tree goes besides this store. */
export interface FileSync {
  /** null while the container is booting, or if it never booted. */
  instance: WebContainer | null;
  saveTemplateData: (data: TemplateFolder) => Promise<void>;
}

interface FileExplorerState {
  playgroundId: string;
  templateData: TemplateFolder | null;
  /** `id` is the file's path from the project root. */
  openFiles: OpenFile[];
  activeFileId: string | null;

  setPlaygroundId: (id: string) => void;
  setTemplateData: (data: TemplateFolder | null) => void;
  setActiveFileId: (fileId: string | null) => void;
  openFile: (file: TemplateFile, parentPath: string) => void;
  closeFile: (fileId: string) => void;
  closeAllFiles: () => void;
  updateFileContent: (fileId: string, content: string) => void;
  saveFiles: (fileIds: string[], sync: FileSync) => Promise<void>;
  handleAddFile: (file: TemplateFile, parentPath: string, sync: FileSync) => Promise<void>;
  handleAddFolder: (folder: TemplateFolder, parentPath: string, sync: FileSync) => Promise<void>;
  handleDeleteFile: (file: TemplateFile, parentPath: string, sync: FileSync) => Promise<void>;
  handleDeleteFolder: (folder: TemplateFolder, parentPath: string, sync: FileSync) => Promise<void>;
  handleRenameFile: (
    file: TemplateFile,
    newFilename: string,
    newExtension: string,
    parentPath: string,
    sync: FileSync,
  ) => Promise<void>;
  handleRenameFolder: (
    folder: TemplateFolder,
    newFolderName: string,
    parentPath: string,
    sync: FileSync,
  ) => Promise<void>;
}

const reportError = (error: unknown) => {
  console.error(error);
  toast.error(error instanceof Error ? error.message : "Something went wrong");
};

/**
 * Mirrors a change into the running container. The saved tree is the source of truth,
 * so a container that is missing or out of step never fails the save itself.
 */
const mirror = async (
  { instance }: FileSync,
  change: (fs: WebContainer["fs"]) => Promise<unknown>,
) => {
  if (!instance) return;
  try {
    await change(instance.fs);
  } catch (error) {
    console.error("Could not update the running project:", error);
    toast.warning("Saved, but the running preview could not be updated");
  }
};

const writeToContainer = async (
  fs: WebContainer["fs"],
  path: string,
  content: string,
) => {
  const slash = path.lastIndexOf("/");
  if (slash > 0) await fs.mkdir(path.slice(0, slash), { recursive: true });
  await fs.writeFile(path, content);
};

export const useFileExplorer = create<FileExplorerState>((set, get) => {
  /**
   * Publishes the new tree before persisting it, so a second change made while the
   * first is still in flight builds on it instead of overwriting it.
   */
  const commit = async (
    change: (tree: TemplateFolder) => TemplateFolder,
    sync: FileSync,
  ) => {
    const previous = get().templateData;
    if (!previous) throw new Error("The playground has not finished loading");

    const next = change(previous);
    set({ templateData: next });
    try {
      await sync.saveTemplateData(next);
    } catch (error) {
      if (get().templateData === next) set({ templateData: previous });
      throw error;
    }
  };

  const editFolder =
    (parentPath: string, edit: (folder: TemplateFolder) => void) =>
    (tree: TemplateFolder) => {
      const next = structuredClone(tree);
      edit(findFolder(next, parentPath));
      return next;
    };

  /** Follows a rename: `from` itself, plus everything below it when it is a folder. */
  const moveOpenFiles = (from: string, to: string, patch?: Partial<TemplateFile>) => {
    const move = (id: string) =>
      id === from || id.startsWith(`${from}/`) ? to + id.slice(from.length) : id;

    set(({ openFiles, activeFileId }) => ({
      openFiles: openFiles.map((file) =>
        move(file.id) === file.id ? file : { ...file, ...patch, id: move(file.id) },
      ),
      activeFileId: activeFileId && move(activeFileId),
    }));
  };

  return {
    templateData: null,
    playgroundId: "",
    openFiles: [],
    activeFileId: null,

    setTemplateData: (data) => set({ templateData: data }),

    setPlaygroundId: (id) => {
      if (get().playgroundId === id) return;
      set({ playgroundId: id, templateData: null, openFiles: [], activeFileId: null });
    },

    setActiveFileId: (fileId) => set({ activeFileId: fileId }),

    openFile: (file, parentPath) => {
      const id = joinPath(parentPath, fileName(file));
      set(({ openFiles }) => ({
        activeFileId: id,
        openFiles: openFiles.some((open) => open.id === id)
          ? openFiles
          : [
              ...openFiles,
              {
                ...file,
                id,
                content: file.content || "",
                originalContent: file.content || "",
                hasUnsavedChanges: false,
              },
            ],
      }));
    },

    closeFile: (fileId) =>
      set(({ openFiles, activeFileId }) => {
        const remaining = openFiles.filter((file) => file.id !== fileId);
        return {
          openFiles: remaining,
          activeFileId:
            activeFileId === fileId ? (remaining.at(-1)?.id ?? null) : activeFileId,
        };
      }),

    closeAllFiles: () => set({ openFiles: [], activeFileId: null }),

    updateFileContent: (fileId, content) =>
      set(({ openFiles }) => ({
        openFiles: openFiles.map((file) =>
          file.id === fileId
            ? { ...file, content, hasUnsavedChanges: content !== file.originalContent }
            : file,
        ),
      })),

    saveFiles: async (fileIds, sync) => {
      const saving = new Map(
        get()
          .openFiles.filter((file) => fileIds.includes(file.id))
          .map((file) => [file.id, file.content]),
      );
      if (saving.size === 0) return;

      try {
        await commit((tree) => writeContents(tree, saving), sync);
      } catch (error) {
        reportError(error);
        return;
      }

      // Compare against what was sent, not what is in the editor now: anything typed
      // while the save was in flight is still unsaved.
      set(({ openFiles }) => ({
        openFiles: openFiles.map((file) => {
          const saved = saving.get(file.id);
          return saved === undefined
            ? file
            : { ...file, originalContent: saved, hasUnsavedChanges: file.content !== saved };
        }),
      }));
      toast.success(
        saving.size === 1 ? `Saved ${fileIds[0]}` : `Saved ${saving.size} files`,
      );

      await mirror(sync, (fs) =>
        Promise.all([...saving].map(([path, content]) => writeToContainer(fs, path, content))),
      );
    },

    handleAddFile: async (file, parentPath, sync) => {
      const name = fileName(file);
      try {
        await commit(
          editFolder(parentPath, (folder) => {
            assertNameAvailable(folder, name);
            folder.items.push(file);
          }),
          sync,
        );
      } catch (error) {
        return reportError(error);
      }
      get().openFile(file, parentPath);
      toast.success(`Created file: ${name}`);
      await mirror(sync, (fs) =>
        writeToContainer(fs, joinPath(parentPath, name), file.content || ""),
      );
    },

    handleAddFolder: async (newFolder, parentPath, sync) => {
      const name = newFolder.folderName;
      try {
        await commit(
          editFolder(parentPath, (folder) => {
            assertNameAvailable(folder, name);
            folder.items.push(newFolder);
          }),
          sync,
        );
      } catch (error) {
        return reportError(error);
      }
      toast.success(`Created folder: ${name}`);
      await mirror(sync, (fs) => fs.mkdir(joinPath(parentPath, name), { recursive: true }));
    },

    handleDeleteFile: async (file, parentPath, sync) => {
      const name = fileName(file);
      const path = joinPath(parentPath, name);
      try {
        await commit(
          editFolder(parentPath, (folder) => {
            folder.items = folder.items.filter(
              (item) => "folderName" in item || fileName(item) !== name,
            );
          }),
          sync,
        );
      } catch (error) {
        return reportError(error);
      }
      get().closeFile(path);
      toast.success(`Deleted file: ${name}`);
      await mirror(sync, (fs) => fs.rm(path, { force: true }));
    },

    handleDeleteFolder: async ({ folderName }, parentPath, sync) => {
      const path = joinPath(parentPath, folderName);
      try {
        await commit(
          editFolder(parentPath, (folder) => {
            folder.items = folder.items.filter(
              (item) => !("folderName" in item) || item.folderName !== folderName,
            );
          }),
          sync,
        );
      } catch (error) {
        return reportError(error);
      }
      get()
        .openFiles.filter((file) => file.id.startsWith(`${path}/`))
        .forEach((file) => get().closeFile(file.id));
      toast.success(`Deleted folder: ${folderName}`);
      await mirror(sync, (fs) => fs.rm(path, { recursive: true, force: true }));
    },

    handleRenameFile: async (file, filename, fileExtension, parentPath, sync) => {
      const oldName = fileName(file);
      const newName = fileName({ filename, fileExtension });
      if (oldName === newName) return;

      const from = joinPath(parentPath, oldName);
      const to = joinPath(parentPath, newName);
      try {
        await commit(
          editFolder(parentPath, (folder) => {
            assertNameAvailable(folder, newName);
            const target = folder.items.find(
              (item): item is TemplateFile =>
                !("folderName" in item) && fileName(item) === oldName,
            );
            if (!target) throw new Error(`File not found: ${from}`);
            Object.assign(target, { filename, fileExtension });
          }),
          sync,
        );
      } catch (error) {
        return reportError(error);
      }
      moveOpenFiles(from, to, { filename, fileExtension });
      toast.success(`Renamed file to: ${newName}`);
      await mirror(sync, (fs) => fs.rename(from, to));
    },

    handleRenameFolder: async ({ folderName }, newFolderName, parentPath, sync) => {
      if (folderName === newFolderName) return;

      const from = joinPath(parentPath, folderName);
      const to = joinPath(parentPath, newFolderName);
      try {
        await commit(
          editFolder(parentPath, (folder) => {
            assertNameAvailable(folder, newFolderName);
            findFolder(folder, folderName).folderName = newFolderName;
          }),
          sync,
        );
      } catch (error) {
        return reportError(error);
      }
      moveOpenFiles(from, to);
      toast.success(`Renamed folder to: ${newFolderName}`);
      await mirror(sync, (fs) => fs.rename(from, to));
    },
  };
});
