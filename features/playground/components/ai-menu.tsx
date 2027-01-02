"use client";

import { useState } from "react";
import { MessageSquare, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChatPanel } from "@/features/ai-chat/chat-panel";

interface AIMenuProps {
  playgroundId: string;
  suggests: boolean;
  onSuggestsChange: (suggests: boolean) => void;
  activeFile?: { name: string; content: string; language: string };
  onInsertCode: (code: string) => void;
}

export function AIMenu({ playgroundId, suggests, onSuggestsChange, activeFile, onInsertCode }: AIMenuProps) {
  const [isChatOpen, setIsChatOpen] = useState(false);

  return (
    <>
      <Button
        size="sm"
        variant={suggests ? "default" : "outline"}
        aria-pressed={suggests}
        title="Suggestions as you type. Press Tab to accept one, or Ctrl+Space to ask."
        onClick={() => onSuggestsChange(!suggests)}
      >
        <Sparkles />
        Suggestions {suggests ? "on" : "off"}
      </Button>
      <Button size="sm" variant="outline" aria-expanded={isChatOpen} onClick={() => setIsChatOpen(!isChatOpen)}>
        <MessageSquare />
        Chat
      </Button>
      <ChatPanel
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        playgroundId={playgroundId}
        activeFile={activeFile}
        onInsertCode={onInsertCode}
      />
    </>
  );
}
