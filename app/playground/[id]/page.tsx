"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Tooltip,
  TooltipProvider,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  SidebarInset,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { usePlayground } from "@/features/playground/hooks/usePlayground";
import { useFileExplorer } from "@/features/playground/hooks/useFileExplorer";
import TemplateFileTree, {
  NewFileDialog,
  NewFolderDialog,
} from "@/features/playground/components/template-file-tree";
import PlaygroundWelcome from "@/features/playground/components/playground-welcome";
import { toast } from "sonner";
import {
  AlertCircle,
  Save,
  X,
  Settings,
  FileText,
  Home,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import PlaygroundEditor from "@/features/playground/components/playground-editor";
import { useWebContainer } from "@/features/webContainers/hooks/useWebContainer";
import { fileName } from "@/features/playground/libs";
import { AIMenu } from "@/features/playground/components/ai-menu";

// xterm reads `self` at import time, which crashes the server render of this page
const WebContainerPreview = dynamic(
  () => import("@/features/webContainers/components/webcontainer-preview"),
  { ssr: false },
);

const Page = () => {
  const [isPreviewVisible, setIsPreviewVisible] = useState(true);
  const { id } = useParams<{ id: string }>();
  const { playground, error, saveTemplateData } = usePlayground(id);
  const [suggests, setSuggests] = useState(true);
  const {
    activeFileId,
    closeAllFiles,
    openFile,
    closeFile,
    updateFileContent,
    saveFiles,
    handleAddFile,
    handleAddFolder,
    handleDeleteFile,
    handleDeleteFolder,
    handleRenameFile,
    handleRenameFolder,
    openFiles,
    templateData,
    setTemplateData,
    setActiveFileId,
    setPlaygroundId,
  } = useFileExplorer();

  const {
    serverUrl,
    isLoading: containerLoading,
    error: containerError,
    instance,
    writeFileSync,
  } = useWebContainer();

  const sync = useMemo(
    () => ({ instance, saveTemplateData }),
    [instance, saveTemplateData],
  );

  // Keep the file explorer store in sync with the loaded playground
  useEffect(() => {
    setPlaygroundId(id);
  }, [id, setPlaygroundId]);

  useEffect(() => {
    return () => {
      useFileExplorer.getState().closeAllFiles();
    };
  }, []);

  useEffect(() => {
    if (playground) setTemplateData(playground.tree);
  }, [playground, setTemplateData]);

  const { setOpen: setSidebarOpen } = useSidebar();
  const [isNewFileDialogOpen, setIsNewFileDialogOpen] = useState(false);
  const [isNewFolderDialogOpen, setIsNewFolderDialogOpen] = useState(false);

  const activeFile = openFiles.find((file) => file.id === activeFileId);
  const hasUnsavedChanges = openFiles.some((file) => file.hasUnsavedChanges);

  const handleCreateFile = (filename: string, fileExtension: string) => {
    setIsNewFileDialogOpen(false);
    handleAddFile({ filename, fileExtension, content: "" }, "", sync);
  };

  const handleCreateFolder = (folderName: string) => {
    setIsNewFolderDialogOpen(false);
    handleAddFolder({ folderName, items: [] }, "", sync);
  };

  // Reads the store at call time so the keyboard listener is not rebound per keystroke
  const handleSave = useCallback(() => {
    const { activeFileId } = useFileExplorer.getState();
    if (activeFileId) saveFiles([activeFileId], sync);
  }, [saveFiles, sync]);

  const handleSaveAll = useCallback(() => {
    const unsaved = useFileExplorer
      .getState()
      .openFiles.filter((file) => file.hasUnsavedChanges);
    if (unsaved.length === 0) {
      toast.info("No unsaved changes");
      return;
    }
    saveFiles(
      unsaved.map((file) => file.id),
      sync,
    );
  }, [saveFiles, sync]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (e.shiftKey) handleSaveAll();
        else handleSave();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleSave, handleSaveAll]);

  // Covers reloads and closing the tab; in-app exits go through confirmDiscard
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsavedChanges]);

  const confirmDiscard = (files: typeof openFiles) => {
    const unsaved = files.filter((file) => file.hasUnsavedChanges);
    return (
      unsaved.length === 0 ||
      window.confirm(
        `Discard unsaved changes to ${unsaved.map((file) => file.id).join(", ")}?`,
      )
    );
  };

  const handleCloseAll = () => {
    if (confirmDiscard(openFiles)) closeAllFiles();
  };

  if (error) {
    return (
      <div className="flex min-h-dvh w-full flex-col items-center justify-center gap-4 p-6 text-center">
        <AlertCircle className="size-10 text-destructive" />
        <p className="max-w-md">{error}</p>
        <div className="flex gap-2">
          <Button onClick={() => window.location.reload()}>Try again</Button>
          <Button variant="outline" asChild>
            <Link href="/dashboard/playgrounds">All playgrounds</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!playground || !templateData) {
    return (
      <p role="status" className="flex min-h-dvh w-full items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        Opening your playground...
      </p>
    );
  }

  return (
    <TooltipProvider>
      <>
        <TemplateFileTree
          data={templateData}
          onFileSelect={openFile}
          selectedPath={activeFileId}
          title="File Explorer"
          onAddFile={(file, parentPath) => handleAddFile(file, parentPath, sync)}
          onAddFolder={(folder, parentPath) =>
            handleAddFolder(folder, parentPath, sync)
          }
          onDeleteFile={(file, parentPath) =>
            handleDeleteFile(file, parentPath, sync)
          }
          onDeleteFolder={(folder, parentPath) =>
            handleDeleteFolder(folder, parentPath, sync)
          }
          onRenameFile={(file, name, extension, parentPath) =>
            handleRenameFile(file, name, extension, parentPath, sync)
          }
          onRenameFolder={(folder, name, parentPath) =>
            handleRenameFolder(folder, name, parentPath, sync)
          }
        />

        <SidebarInset className="min-w-0">
          <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
            <SidebarTrigger className="-ml-1" />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button size="sm" variant="ghost" asChild>
                  <Link
                    href="/dashboard/playgrounds"
                    aria-label="All playgrounds"
                    onClick={(e) => {
                      if (!confirmDiscard(openFiles)) e.preventDefault();
                    }}
                  >
                    <Home className="size-4" />
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent>All playgrounds</TooltipContent>
            </Tooltip>
            <Separator orientation="vertical" className="mr-2 h-4" />

            <div className="flex flex-1 items-center gap-2">
              <div className="flex flex-col flex-1">
                <h1 className="text-sm font-medium">
                  {playground.title}
                </h1>

                <p className="text-xs text-muted-foreground">
                  {openFiles.length} File(s) open
                  {hasUnsavedChanges && " • Unsaved changes"}
                </p>
              </div>

              <div className="flex items-center gap-1">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      size={"sm"}
                      variant={"outline"}
                      onClick={handleSave}
                      disabled={!activeFile || !activeFile.hasUnsavedChanges}
                    >
                      <Save className="size-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Save (Ctrl + S)</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      size={"sm"}
                      variant={"outline"}
                      onClick={handleSaveAll}
                      disabled={!hasUnsavedChanges}
                    >
                      <Save className="size-4" /> All
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Save All (Ctrl+Shift+S)</TooltipContent>
                </Tooltip>

                <AIMenu
                  playgroundId={id}
                  suggests={suggests}
                  onSuggestsChange={setSuggests}
                  activeFile={
                    activeFile && {
                      name: activeFile.id,
                      content: activeFile.content,
                      language: activeFile.fileExtension,
                    }
                  }
                  // ponytail: appends at end of file; insert at cursor needs editor ref plumbing
                  onInsertCode={(code) => {
                    if (!activeFile || !activeFileId) {
                      toast.error("Open a file to insert code into");
                      return;
                    }
                    const sep = activeFile.content.endsWith("\n") || !activeFile.content ? "" : "\n";
                    updateFileContent(
                      activeFileId,
                      activeFile.content + sep + code.replace(/\n$/, "") + "\n",
                    );
                    toast.success(`Inserted into ${fileName(activeFile)}`);
                  }}
                />

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size={"sm"} variant={"outline"}>
                      <Settings className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() => setIsPreviewVisible(!isPreviewVisible)}
                    >
                      {isPreviewVisible ? "Hide" : "Show"} Preview
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleCloseAll}>
                      Close All Files
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </header>

          <div className="h-[calc(100vh-4rem)]">
            {openFiles.length > 0 ? (
              <div className="flex flex-col h-full">
                <div className="border-b bg-muted/30">
                  <Tabs
                    value={activeFileId || ""}
                    onValueChange={setActiveFileId}
                  >
                    <div className="flex items-center justify-between px-4 py-2">
                      <TabsList className="h-8 bg-transparent p-0">
                        {openFiles.map((file) => (
                          <TabsTrigger
                            key={file.id}
                            value={file.id}
                            className="h-8 px-3 relative data-[state=active]:bg-background data-[state=active]:shadow-sm group"
                          >
                            <div className="flex items-center gap-2">
                              <FileText className="size-3" />
                              <span title={file.id}>
                                {/* Show the path only when the name alone is ambiguous */}
                                {openFiles.some(
                                  (other) =>
                                    other !== file &&
                                    fileName(other) === fileName(file),
                                )
                                  ? file.id
                                  : fileName(file)}
                              </span>
                              {file.hasUnsavedChanges && (
                                <span className="h-2 w-2 rounded-full bg-orange-500" />
                              )}
                              <span
                                className="ml-2 h-4 w-4 hover:bg-destructive hover:text-destructive-foreground rounded-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (confirmDiscard([file])) closeFile(file.id);
                                }}
                              >
                                <X className="h-3 w-3" />
                              </span>
                            </div>
                          </TabsTrigger>
                        ))}
                      </TabsList>

                      {openFiles.length > 1 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={handleCloseAll}
                          className="h-6 px-2 text-xs"
                        >
                          Close All
                        </Button>
                      )}
                    </div>
                  </Tabs>
                </div>

                <div className="flex-1 min-h-0">
                  <ResizablePanelGroup
                    className="h-full"
                    orientation="horizontal"
                  >
                    <ResizablePanel
                      defaultSize={50}
                      minSize={20}
                      className="h-full min-w-0 overflow-hidden"
                    >
                      {activeFile && (
                        <PlaygroundEditor
                          file={activeFile}
                          suggests={suggests}
                          onChange={(value) => updateFileContent(activeFile.id, value)}
                        />
                      )}
                    </ResizablePanel>

                    {isPreviewVisible && (
                      <>
                        <ResizableHandle withHandle />
                        <ResizablePanel
                          defaultSize={50}
                          minSize={20}
                          className="h-full min-w-0 overflow-hidden"
                        >
                          <WebContainerPreview
                            templateData={templateData}
                            playgroundId={id}
                            instance={instance}
                            writeFileSync={writeFileSync}
                            isLoading={containerLoading}
                            error={containerError}
                            serverUrl={serverUrl!}
                            forceResetup={false}
                          />
                        </ResizablePanel>
                      </>
                    )}
                  </ResizablePanelGroup>
                </div>
              </div>
            ) : (
              <PlaygroundWelcome
                title={playground.title}
                templateData={templateData}
                onFileSelect={openFile}
                onNewFile={() => setIsNewFileDialogOpen(true)}
                onNewFolder={() => setIsNewFolderDialogOpen(true)}
                onOpenExplorer={() => setSidebarOpen(true)}
              />
            )}
          </div>
        </SidebarInset>

        <NewFileDialog
          isOpen={isNewFileDialogOpen}
          onClose={() => setIsNewFileDialogOpen(false)}
          onCreateFile={handleCreateFile}
        />
        <NewFolderDialog
          isOpen={isNewFolderDialogOpen}
          onClose={() => setIsNewFolderDialogOpen(false)}
          onCreateFolder={handleCreateFolder}
        />
      </>
    </TooltipProvider>
  );
};

export default Page;
