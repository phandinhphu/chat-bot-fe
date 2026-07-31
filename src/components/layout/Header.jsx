import { useContext } from 'react';
import { useTheme } from 'next-themes';
import { useNavigate, useParams } from 'react-router-dom';
import { Sun, Moon, LogOut, Menu } from 'lucide-react';
import { AuthContext } from '../../store/AuthContext';
import { useConversations } from '../../hooks/useConversations';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
  DropdownMenuGroup,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useQueryClient } from '@tanstack/react-query';

/**
 * Header chứa logo, tiêu đề conversation active, và user menu
 * @param {Function} onMenuToggle - Callback toggle sidebar trên mobile
 */
export function Header({ onMenuToggle }) {
  const { user, logout } = useContext(AuthContext);
  const { theme, setTheme } = useTheme();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { conversationId } = useParams();
  const { conversations } = useConversations();

  // Tìm conversation đang active
  const activeConversation = conversations.find(
    (c) => String(c.id) === String(conversationId)
  );

  // Chữ cái đầu của username cho avatar fallback
  const userInitials = user?.username
    ? user.username.slice(0, 2).toUpperCase()
    : 'U';

  const handleLogout = async () => {
    await logout();
    queryClient.clear();
    navigate('/login', { replace: true });
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <header className="flex h-14 shrink-0 items-center border-b border-border bg-background px-4 gap-3">
      {/* Mobile hamburger */}
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0 md:hidden"
        onClick={onMenuToggle}
        aria-label="Mở menu"
      >
        <Menu className="h-5 w-5" />
      </Button>

      {/* Conversation title (center) */}
      <div className="flex-1 min-w-0 flex items-center gap-2">
        {activeConversation ? (
          <>
            <h1 className="truncate text-sm font-semibold text-foreground">
              {activeConversation.title}
            </h1>
            {(activeConversation.provider || activeConversation.model) && (
              <span className="hidden sm:inline-flex items-center shrink-0 gap-1 rounded-full border border-border bg-muted px-2.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-green-500 shrink-0" />
                {activeConversation.provider && `[${activeConversation.provider}] `}
                {activeConversation.model || 'Mặc định'}
              </span>
            )}
          </>
        ) : (
          <h1 className="text-sm font-semibold text-muted-foreground">AI RAG Chatbot</h1>
        )}
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-2">
        {/* Theme toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          aria-label="Chuyển đổi giao diện"
          className="text-muted-foreground hover:text-foreground"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </Button>

        {/* User dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="h-8 w-8 rounded-full p-0"
              aria-label="Tùy chọn tài khoản"
            >
              <Avatar size="sm">
                <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuGroup>
              <DropdownMenuLabel>
                <div className="flex flex-col gap-0.5">
                  <span className="font-medium text-foreground">{user?.username ?? 'Người dùng'}</span>
                  <span className="text-xs text-muted-foreground truncate">{user?.email ?? ''}</span>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            
            <DropdownMenuSeparator />

            <DropdownMenuItem
              variant="destructive"
              onClick={handleLogout}
              className="gap-2 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Đăng xuất
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
