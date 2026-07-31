import { useEffect, useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Pencil, Bot, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { useProviders, useProviderModels } from '../../hooks/useConversations';
import { cn } from '@/lib/utils';

const schema = z.object({
  title: z
    .string()
    .min(1, 'Tiêu đề không được để trống')
    .max(100, 'Tiêu đề tối đa 100 ký tự')
    .trim(),
  provider: z.string().min(1, 'Vui lòng chọn nhà cung cấp AI'),
  model: z.string().optional(),
  temperature: z
    .preprocess((val) => (val === '' || val === undefined ? undefined : Number(val)), z.number().min(0.0).max(2.0).optional()),
  maxTokens: z
    .preprocess((val) => (val === '' || val === undefined ? undefined : Number(val)), z.number().int().min(1).optional()),
  promptTemplate: z.string().optional(),
});

/**
 * Dialog cấu hình cài đặt và tiêu đề của cuộc trò chuyện.
 * @param {boolean} open
 * @param {Function} onOpenChange
 * @param {{ id: string|number, title: string, provider?: string, model?: string, temperature?: number, maxTokens?: number, promptTemplate?: string } | null} conversation
 * @param {Function} onRename - Callback khi submit (nhận { id, title, provider, model, temperature, maxTokens, promptTemplate })
 * @param {boolean} isLoading
 */
export function RenameConversationDialog({
  open,
  onOpenChange,
  conversation,
  onRename,
  isLoading,
}) {
  const { data: providers = [], isLoading: isLoadingProviders } = useProviders();
  const [showAdvanced, setShowAdvanced] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      provider: '',
      model: '',
      temperature: 0.7,
      maxTokens: '',
      promptTemplate: '',
    },
  });

  const selectedProvider = watch('provider');
  const tempVal = watch('temperature');

  const { data: models = [], isLoading: isLoadingModels } = useProviderModels(selectedProvider);

  // Cập nhật giá trị mặc định khi conversation thay đổi hoặc dialog mở
  useEffect(() => {
    if (open && conversation) {
      reset({
        title: conversation.title,
        provider: conversation.provider ?? '',
        model: conversation.model ?? '',
        temperature: conversation.temperature ?? 0.7,
        maxTokens: conversation.maxTokens ?? '',
        promptTemplate: conversation.promptTemplate ?? '',
      });
      setShowAdvanced(false);
    }
  }, [open, conversation, reset]);

  // Tự động chọn Provider đầu tiên khi providers khả dụng, dialog mở, và chưa có provider nào được chọn
  useEffect(() => {
    if (open && providers.length > 0 && !selectedProvider) {
      const activeProviders = providers.filter(p => p.enabled);
      if (activeProviders.length > 0) {
        setValue('provider', activeProviders[0].id);
      }
    }
  }, [open, providers, selectedProvider, setValue]);

  // Cần theo dõi sự thay đổi của provider. Tuy nhiên, khi Dialog mở lên, nếu conversation đã có provider,
  // ta muốn giữ nguyên model của conversation đó thay vì reset về trống.
  // Do đó, ta chỉ reset model khi provider thực sự được thay đổi bởi hành động của người dùng sau khi dialog đã mở và nạp xong data cũ.
  const prevConversationIdRef = useRef(null);
  const prevProviderRef = useRef(null);

  useEffect(() => {
    if (open && conversation) {
      if (prevConversationIdRef.current !== conversation.id) {
        prevConversationIdRef.current = conversation.id;
        prevProviderRef.current = conversation.provider;
      } else if (selectedProvider !== prevProviderRef.current) {
        // Chỉ reset model khi user thay đổi provider sang một giá trị khác với provider hiện tại của conversation
        setValue('model', '');
        prevProviderRef.current = selectedProvider;
      }
    }
  }, [open, conversation, selectedProvider, setValue]);

  const onSubmit = (data) => {
    if (!conversation) return;
    onRename({
      id: conversation.id,
      title: data.title,
      provider: data.provider,
      model: data.model || undefined,
      temperature: data.temperature !== undefined ? data.temperature : undefined,
      maxTokens: data.maxTokens !== undefined ? data.maxTokens : undefined,
      promptTemplate: data.promptTemplate || undefined,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Pencil className="h-5 w-5 text-primary" />
            <DialogTitle>Cài đặt cuộc trò chuyện</DialogTitle>
          </div>
          <DialogDescription>
            Cập nhật tiêu đề, mô hình AI hoặc các cấu hình nâng cao khác.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Tiêu đề */}
          <div>
            <Input
              id="rename-conversation-title"
              placeholder="Tiêu đề cuộc trò chuyện..."
              autoFocus
              {...register('title')}
              className={errors.title ? 'border-destructive' : ''}
            />
            {errors.title && (
              <p className="mt-1 text-xs text-destructive">{errors.title.message}</p>
            )}
          </div>

          {/* Chọn nhà cung cấp AI */}
          <div>
            <label
              htmlFor="rename-conversation-provider"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
            >
              <Bot className="h-3.5 w-3.5" />
              AI Provider / Nhà cung cấp
            </label>
            <div className="relative">
              <select
                id="rename-conversation-provider"
                {...register('provider')}
                disabled={isLoadingProviders}
                className="w-full appearance-none rounded-md border border-input bg-background px-3 py-2 pr-8 text-sm text-foreground shadow-sm transition-colors focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20 disabled:opacity-50"
              >
                <option value="" disabled hidden>Chọn nhà cung cấp...</option>
                {isLoadingProviders ? (
                  <option disabled>Đang tải nhà cung cấp...</option>
                ) : (
                  providers
                    .filter((p) => p.enabled)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.displayName}
                      </option>
                    ))
                )}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center">
                {isLoadingProviders ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                )}
              </div>
            </div>
            {errors.provider && (
              <p className="mt-1 text-xs text-destructive">{errors.provider.message}</p>
            )}
          </div>

          {/* Chọn mô hình */}
          <div>
            <label
              htmlFor="rename-conversation-model"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
            >
              <Bot className="h-3.5 w-3.5" />
              Mô hình AI
            </label>
            <div className="relative">
              <select
                id="rename-conversation-model"
                {...register('model')}
                disabled={!selectedProvider || isLoadingModels}
                className="w-full appearance-none rounded-md border border-input bg-background px-3 py-2 pr-8 text-sm text-foreground shadow-sm transition-colors focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20 disabled:opacity-50"
              >
                <option value="">Mặc định của nhà cung cấp</option>
                {isLoadingModels ? (
                  <option disabled>Đang tải mô hình...</option>
                ) : (
                  models.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))
                )}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center">
                {isLoadingModels ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                )}
              </div>
            </div>
          </div>

          {/* Advanced Settings Toggle */}
          <div className="border-t border-border pt-3 mt-1">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer focus:outline-none"
            >
              {showAdvanced ? (
                <>
                  <ChevronUp className="h-3 w-3" />
                  Ẩn cấu hình nâng cao
                </>
              ) : (
                <>
                  <ChevronDown className="h-3 w-3" />
                  Cấu hình nâng cao
                </>
              )}
            </button>
          </div>

          {/* Advanced Settings Panel */}
          {showAdvanced && (
            <div className="space-y-3.5 pt-1 mt-1 animate-in fade-in duration-200">
              {/* Temperature */}
              <div>
                <label
                  htmlFor="rename-conversation-temp"
                  className="mb-1 flex items-center justify-between text-xs font-medium text-muted-foreground"
                >
                  <span>Độ sáng tạo (Temperature)</span>
                  <span className="text-primary font-mono font-semibold">{tempVal !== undefined ? tempVal : '0.7'}</span>
                </label>
                <div className="flex items-center gap-3">
                  <input
                    id="rename-conversation-temp"
                    type="range"
                    min="0.0"
                    max="2.0"
                    step="0.1"
                    {...register('temperature')}
                    className="w-full h-1 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                  />
                </div>
                <p className="mt-0.5 text-[10px] text-muted-foreground leading-normal">
                  Thấp (0.0): chính xác, ổn định. Cao (2.0): sáng tạo, ngẫu hứng. Mặc định: 0.7.
                </p>
                {errors.temperature && (
                  <p className="mt-0.5 text-xs text-destructive">{errors.temperature.message}</p>
                )}
              </div>

              {/* Max Tokens */}
              <div>
                <label
                  htmlFor="rename-conversation-tokens"
                  className="mb-1 block text-xs font-medium text-muted-foreground"
                >
                  Số lượng token tối đa (Max Tokens)
                </label>
                <Input
                  id="rename-conversation-tokens"
                  type="number"
                  min="1"
                  placeholder="Mặc định của hệ thống"
                  {...register('maxTokens')}
                  className={errors.maxTokens ? 'border-destructive' : ''}
                />
                <p className="mt-0.5 text-[10px] text-muted-foreground leading-normal">
                  Giới hạn số token tối đa mà mô hình sinh ra cho câu trả lời.
                </p>
                {errors.maxTokens && (
                  <p className="mt-0.5 text-xs text-destructive">{errors.maxTokens.message}</p>
                )}
              </div>

              {/* Prompt Template */}
              <div>
                <label
                  htmlFor="rename-conversation-prompt"
                  className="mb-1 block text-xs font-medium text-muted-foreground"
                >
                  Mẫu prompt hệ thống (System Prompt)
                </label>
                <textarea
                  id="rename-conversation-prompt"
                  placeholder="Bạn là trợ lý AI chuyên nghiệp. Hãy dựa vào tài liệu sau để trả lời:\n\n{context}"
                  rows={3}
                  {...register('promptTemplate')}
                  className={cn(
                    "flex min-h-16 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 dark:bg-input/30",
                    errors.promptTemplate ? 'border-destructive' : ''
                  )}
                />
                <p className="mt-0.5 text-[10px] text-muted-foreground leading-normal">
                  Hệ thống sẽ chèn tài liệu vào placeholder <code className="bg-muted px-1 py-0.5 rounded font-mono text-[9px]">{'{context}'}</code>. Nếu thiếu, ngữ cảnh sẽ được tự động nối vào cuối prompt.
                </p>
                {errors.promptTemplate && (
                  <p className="mt-0.5 text-xs text-destructive">{errors.promptTemplate.message}</p>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Đang lưu...' : 'Lưu'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
