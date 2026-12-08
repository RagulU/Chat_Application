import React, { useState } from 'react';
import type { Message, User } from '../../types';
import { useChat } from '../../context/ChatContext';
import {
  Smile,
  Pin,
  Trash2,
  FileText,
  Download,
  FileArchive,
  Film,
  Code2,
  FileCheck,
  Check,
  CheckCheck,
} from 'lucide-react';

interface MessageItemProps {
  message: Message;
  sender: User | undefined;
  isCurrentUser: boolean;
  isDarkSurface?: boolean;
}

const COMMON_EMOJIS = ['👍', '❤️', '🚀', '🔥', '👀', '🎉', '👏', '🤝', '💯', '✨'];

export const MessageItem: React.FC<MessageItemProps> = ({
  message,
  sender,
  isCurrentUser,
  isDarkSurface = false,
}) => {
  const {
    currentUser,
    users,
    isAdmin,
    activeGroup,
    toggleReaction,
    togglePinMessage,
    requestDeleteMessage,
    openUserProfile,
  } = useChat();

  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const canDelete =
    isCurrentUser || isAdmin || (activeGroup && activeGroup.adminIds.includes(currentUser.id));

  // WhatsApp-style Read Receipt calculation
  const readersExcludingSender = (message.readBy || []).filter(
    (id) => id !== message.senderId
  );
  const isSendingTemp = message.id.startsWith('temp-');
  const isViewed = readersExcludingSender.length > 0;
  const readerNames = readersExcludingSender
    .map((id) => users.find((u) => u.id === id)?.name || 'Member')
    .filter(Boolean);

  const renderSenderBadge = () => {
    if (!sender) return null;
    if (sender.role === 'admin') {
      return (
        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-purple-50 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
          ADMIN
        </span>
      );
    }
    if (sender.role === 'tl') {
      return (
        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
          TL
        </span>
      );
    }
    if (sender.role === 'employee') {
      return (
        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D]">
          EMPLOYEE
        </span>
      );
    }
    if (sender.role === 'intern') {
      return (
        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
          INTERN
        </span>
      );
    }
    return (
      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-[#EAE2D3] dark:bg-[#222B25] text-[#544F45] dark:text-[#C8C3BA] border border-[#DFD6C7] dark:border-[#2E3732]">
        MEMBER
      </span>
    );
  };

  const isGroupAdminInChannel = activeGroup?.adminIds.includes(sender?.id || '');

  // System notification format
  if (message.isSystem) {
    return (
      <div className="py-2 px-4 my-1 flex items-center justify-center text-center">
        <div className="bg-[#F5EFE6]/95 dark:bg-[#1B221E]/90 backdrop-blur-xs text-[#544F45] dark:text-[#C8C3BA] text-xs px-3 py-1 rounded-full border border-[#E6DFD3] dark:border-[#2B332E] flex items-center gap-2 shadow-2xs">
          <span>{message.content}</span>
          <span className="text-[10px] text-[#8C8375] dark:text-[#7E8A82]">
            {new Date(message.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        </div>
      </div>
    );
  }

  const renderFormattedContent = (content: string, isSelf: boolean) => {
    if (content.startsWith('```') && content.endsWith('```')) {
      const lines = content.slice(3, -3).trim().split('\n');
      const code = lines.slice(1).join('\n') || lines.join('\n');

      return (
        <div
          className={`my-1.5 rounded-lg overflow-hidden border text-xs font-mono p-3 ${
            isSelf
              ? 'border-[#1E4D36] bg-[#142E20] text-[#DCEADF]'
              : 'border-[#2B3E32] bg-[#1E2E25] text-[#DCEADF]'
          }`}
        >
          <pre className="overflow-x-auto">{code}</pre>
        </div>
      );
    }

    const parts = content.split(/(@[a-zA-Z0-9_\s]+)/g);
    return (
      <p
        className={`text-xs leading-relaxed whitespace-pre-wrap break-words ${
          isSelf ? 'text-white' : 'text-[#2D2A26] dark:text-[#EAE6DF]'
        }`}
      >
        {parts.map((part, i) => {
          if (part.startsWith('@')) {
            const mentionLookup = part.slice(1).trim().toLowerCase();
            const matchedUser = users.find(
              (u) =>
                u.name.toLowerCase() === mentionLookup ||
                (u.username && u.username.toLowerCase() === mentionLookup)
            );
            if (matchedUser) {
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => openUserProfile(matchedUser)}
                  className={`font-semibold px-1 py-0.5 rounded border hover:underline cursor-pointer ${
                    isSelf
                      ? 'text-white bg-white/20 border-white/30'
                      : 'text-[#226144] dark:text-emerald-300 bg-[#EAF3ED] dark:bg-[#1F3A2B] border-[#CFE4D7] dark:border-[#2C523D]'
                  }`}
                  title={`View ${matchedUser.name}'s profile`}
                >
                  {part}
                </button>
              );
            }
            return (
              <span
                key={i}
                className={`font-semibold px-1 py-0.5 rounded border ${
                  isSelf
                    ? 'text-white bg-white/20 border-white/30'
                    : 'text-[#226144] dark:text-emerald-300 bg-[#EAF3ED] dark:bg-[#1F3A2B] border-[#CFE4D7] dark:border-[#2C523D]'
                }`}
              >
                {part}
              </span>
            );
          }
          return part;
        })}
      </p>
    );
  };

  const getAttachmentIcon = (type?: string) => {
    switch (type) {
      case 'image':
        return <Film className="w-5 h-5 text-sky-600" />;
      case 'video':
        return <Film className="w-5 h-5 text-purple-600" />;
      case 'archive':
        return <FileArchive className="w-5 h-5 text-amber-600" />;
      case 'code':
        return <Code2 className="w-5 h-5 text-emerald-600" />;
      default:
        return <FileText className="w-5 h-5 text-[#226144] dark:text-emerald-400" />;
    }
  };

  const formattedTime = new Date(message.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      className={`group relative flex gap-2 sm:gap-2.5 px-1 sm:px-2 py-1 transition-colors ${
        isCurrentUser ? 'flex-row-reverse justify-start' : 'justify-start'
      }`}
    >
      {/* Sender Avatar */}
      <button
        type="button"
        onClick={() => {
          const target = isCurrentUser ? currentUser : sender;
          if (target) openUserProfile(target);
        }}
        className="shrink-0 mt-0.5 cursor-pointer rounded-full focus:outline-none"
        title={`View ${isCurrentUser ? currentUser?.name : sender?.name || 'User'}'s profile`}
      >
        <img
          src={
            (isCurrentUser ? currentUser?.avatar : sender?.avatar) ||
            sender?.avatar ||
            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'
          }
          alt={isCurrentUser ? currentUser?.name || 'You' : sender?.name || 'User'}
          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover ring-1 ${
            isCurrentUser ? 'ring-[#226144]/40' : 'ring-[#DCD5C6] dark:ring-[#2E3732]'
          }`}
        />
      </button>

      {/* Message Content Column */}
      <div
        className={`flex flex-col min-w-0 max-w-[82%] sm:max-w-[72%] ${
          isCurrentUser ? 'items-end' : 'items-start'
        }`}
      >
        <div
          className={`flex items-center gap-1.5 mb-1 px-1.5 py-0.5 rounded-full flex-wrap ${
            isCurrentUser ? 'flex-row-reverse' : ''
          } ${isDarkSurface ? 'bg-black/35 backdrop-blur-2xs' : ''}`}
        >
          <button
            type="button"
            onClick={() => {
              const target = isCurrentUser ? currentUser : sender;
              if (target) openUserProfile(target);
            }}
            className={`text-xs font-bold hover:underline cursor-pointer text-left ${
              isCurrentUser
                ? isDarkSurface
                  ? 'text-emerald-300'
                  : 'text-[#226144]'
                : isDarkSurface
                ? 'text-white'
                : 'text-[#2D2A26] dark:text-[#EAE6DF]'
            }`}
            title="Click to view profile"
          >
            {isCurrentUser ? 'You' : sender?.name || 'Unknown User'}
          </button>
          {renderSenderBadge()}
          {isGroupAdminInChannel && sender?.role !== 'admin' && (
            <span className="text-[9px] font-semibold bg-[#EFE9DF] dark:bg-[#222B25] text-[#544F45] dark:text-[#C8C3BA] px-1 rounded">
              Channel Lead
            </span>
          )}
          {message.isPinned && (
            <span className="flex items-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-300">
              <Pin className="w-2.5 h-2.5" /> Pinned
            </span>
          )}
        </div>

        {/* Message Bubble Card */}
        <div
          className={`w-fit max-w-full rounded-2xl px-3.5 pt-2.5 pb-2 shadow-xs text-left transition-all ${
            isCurrentUser
              ? 'bg-[#226144] text-white rounded-tr-xs'
              : 'bg-[#FCFAF6] dark:bg-[#1B221E] border border-[#E6DFD3] dark:border-[#2B332E] text-[#2D2A26] dark:text-[#EAE6DF] rounded-tl-xs'
          } ${message.isPinned ? 'ring-2 ring-amber-400/80' : ''}`}
        >
          {/* Text */}
          <div>{renderFormattedContent(message.content, isCurrentUser)}</div>

          {/* Attachments */}
          {message.attachments && message.attachments.length > 0 && (
            <div className="mt-2 space-y-2">
              {message.attachments.map((att, idx) => (
                <div key={idx}>
                  {att.type === 'image' && att.url ? (
                    <div
                      className={`rounded-xl overflow-hidden border max-w-full sm:max-w-sm shadow-2xs ${
                        isCurrentUser
                          ? 'border-white/20 bg-black/20'
                          : 'border-[#E6DFD3] dark:border-[#2B332E] bg-white dark:bg-[#141916]'
                      }`}
                    >
                      <img
                        src={att.url}
                        alt={att.name}
                        className="w-full h-auto object-cover max-h-60"
                      />
                      <div
                        className={`p-2 text-[11px] flex items-center justify-between ${
                          isCurrentUser
                            ? 'bg-[#1B4D36] text-white'
                            : 'bg-[#F5EFE6] dark:bg-[#161B18] text-[#2D2A26] dark:text-[#EAE6DF]'
                        }`}
                      >
                        <span className="truncate font-semibold">{att.name}</span>
                        <span
                          className={`text-[10px] font-mono shrink-0 ml-2 ${
                            isCurrentUser ? 'text-emerald-200' : 'text-[#8C8375]'
                          }`}
                        >
                          {att.size}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3 rounded-xl max-w-full sm:max-w-md shadow-2xs ${
                        isCurrentUser
                          ? 'bg-[#1B4D36] border border-[#2B6849] text-white'
                          : 'bg-[#FCFAF6] dark:bg-[#161B18] border border-[#DFD6C7] dark:border-[#2B332E] text-[#2D2A26] dark:text-[#EAE6DF]'
                      }`}
                    >
                      <div
                        className={`p-2.5 rounded-xl shrink-0 border ${
                          isCurrentUser
                            ? 'bg-[#143B29] text-emerald-300 border-[#24583D]'
                            : 'bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border-[#CFE4D7] dark:border-[#2C523D]'
                        }`}
                      >
                        {getAttachmentIcon(att.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div
                          className={`text-xs font-bold truncate ${
                            isCurrentUser ? 'text-white' : 'text-[#2D2A26] dark:text-[#EAE6DF]'
                          }`}
                        >
                          {att.name}
                        </div>
                        <div
                          className={`text-[10px] flex items-center gap-1.5 mt-0.5 ${
                            isCurrentUser
                              ? 'text-emerald-100'
                              : 'text-[#736B5E] dark:text-[#9CA89F]'
                          }`}
                        >
                          <span
                            className={`font-mono font-bold ${
                              isCurrentUser
                                ? 'text-emerald-300'
                                : 'text-[#226144] dark:text-emerald-400'
                            }`}
                          >
                            {att.size}
                          </span>
                          <span>• Up to 1GB Verified Attachment</span>
                        </div>
                      </div>
                      {att.url ? (
                        <a
                          href={att.url}
                          download={att.name}
                          className={`p-1.5 rounded-lg transition-colors ${
                            isCurrentUser
                              ? 'text-white hover:bg-white/10'
                              : 'text-[#226144] dark:text-emerald-400 hover:bg-[#EAE2D3] dark:hover:bg-[#222B25]'
                          }`}
                          title="Download file"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                      ) : (
                        <button
                          onClick={() => alert(`Opening ${att.name} (${att.size})`)}
                          className={`p-1.5 rounded-lg transition-colors ${
                            isCurrentUser
                              ? 'text-emerald-300 hover:bg-white/10'
                              : 'text-[#544F45] hover:bg-[#EAE2D3]'
                          }`}
                          title="File ready"
                        >
                          <FileCheck className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Bottom-right WhatsApp-style Timestamp + Read Receipt Checkmarks */}
          <div
            className={`mt-1 flex items-center justify-end gap-1 text-[10px] select-none ${
              isCurrentUser ? 'text-emerald-100/80' : 'text-[#8C8375] dark:text-[#7E8A82]'
            }`}
          >
            <span>{formattedTime}</span>

            {isCurrentUser && (
              <span
                className="inline-flex items-center ml-0.5"
                title={
                  isSendingTemp
                    ? 'Sending...'
                    : isViewed
                    ? `Viewed by ${readerNames.join(', ')}`
                    : 'Delivered (not yet viewed)'
                }
              >
                {isSendingTemp ? (
                  <Check className="w-3.5 h-3.5 text-white/65 stroke-[2.2]" />
                ) : isViewed ? (
                  <CheckCheck className="w-4 h-4 text-[#53BDEB] stroke-[2.5]" />
                ) : (
                  <CheckCheck className="w-4 h-4 text-white/65 stroke-[2.2]" />
                )}
              </span>
            )}
          </div>
        </div>

        {/* Emoji Reactions List */}
        {message.reactions && Object.keys(message.reactions).length > 0 && (
          <div
            className={`flex flex-wrap items-center gap-1.5 mt-1.5 ${
              isCurrentUser ? 'justify-end' : 'justify-start'
            }`}
          >
            {Object.entries(message.reactions).map(([emoji, userIds]) => {
              const hasReacted = userIds.includes(currentUser.id);

              return (
                <button
                  key={emoji}
                  onClick={() => toggleReaction(message.id, emoji)}
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs transition-all cursor-pointer ${
                    hasReacted
                      ? 'bg-[#EAF3ED] dark:bg-[#1F3A2B] border border-[#226144] text-[#226144] dark:text-emerald-300 font-bold'
                      : 'bg-[#F5EFE6] dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] text-[#544F45] dark:text-[#C8C3BA] hover:bg-[#EAE2D3] dark:hover:bg-[#222B25]'
                  }`}
                >
                  <span>{emoji}</span>
                  <span className="text-[11px] font-mono">{userIds.length}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Floating Action Menu (Always reachable on touch devices, hover on desktop) */}
      <div
        className={`opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity bg-white/95 dark:bg-[#181D1A]/95 border border-[#E6DFD3] dark:border-[#2B332E] rounded-lg shadow-sm flex items-center p-0.5 gap-0.5 self-center shrink-0 z-10 ${
          isCurrentUser ? 'mr-0.5 sm:mr-1' : 'ml-0.5 sm:ml-1'
        }`}
      >
        <div className="relative">
          <button
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            className="p-1 text-[#666055] dark:text-[#9CA89F] hover:text-[#226144] hover:bg-[#F5EFE6] dark:hover:bg-[#222B25] rounded cursor-pointer"
            title="Add Reaction"
          >
            <Smile className="w-3.5 h-3.5" />
          </button>

          {showEmojiPicker && (
            <div
              className={`absolute bottom-full mb-1 bg-white dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] rounded-lg shadow-lg p-1.5 flex flex-wrap sm:flex-nowrap gap-1 max-w-[14rem] sm:max-w-none z-30 ${
                isCurrentUser ? 'right-0' : 'left-0'
              }`}
            >
              {COMMON_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => {
                    toggleReaction(message.id, emoji);
                    setShowEmojiPicker(false);
                  }}
                  className="p-1 hover:bg-[#F5EFE6] dark:hover:bg-[#222B25] rounded text-sm hover:scale-125 transition-transform cursor-pointer"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={() => togglePinMessage(message.id)}
          className={`p-1 rounded cursor-pointer ${
            message.isPinned
              ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60'
              : 'text-[#666055] dark:text-[#9CA89F] hover:text-[#226144] hover:bg-[#F5EFE6] dark:hover:bg-[#222B25]'
          }`}
          title={message.isPinned ? 'Unpin message' : 'Pin message'}
        >
          <Pin className="w-3.5 h-3.5" />
        </button>

        {canDelete && (
          <button
            type="button"
            onClick={() => requestDeleteMessage(message)}
            className="p-1 text-[#666055] dark:text-[#9CA89F] hover:text-rose-600 hover:bg-[#F5EFE6] dark:hover:bg-[#222B25] rounded cursor-pointer"
            title="Delete message"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
