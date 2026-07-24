import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Eye, EyeOff, Loader2, Mail, Lock, User, UserPlus } from 'lucide-react';
import { motion } from 'framer-motion';

import AuthLayout from '../components/auth/AuthLayout';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { registerSchema } from '../utils/validators';
import * as authApi from '../api/authApi';
import { useAuth } from '../hooks/useAuth';

// Animation variants
const formVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
};

const fieldVariants = {
  hidden: { opacity: 0, x: -10 },
  visible: (i) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.07, duration: 0.35, ease: 'easeOut' },
  }),
};

export default function RegisterPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: '', email: '', password: '' },
  });

  const onSubmit = async (values) => {
    try {
      const response = await authApi.register(values);
      // Auto-login user with token returned from register API
      login(response);
      toast.success('Đăng ký thành công! Chào mừng bạn đến với AI RAG Chatbot 🎉');
      navigate('/', { replace: true });
    } catch (err) {
      const status = err?.response?.status;
      const message = err?.response?.data?.message;

      if (message?.toLowerCase().includes('email is already taken')) {
        toast.error('Email này đã được sử dụng. Vui lòng chọn email khác.');
      } else if (message?.toLowerCase().includes('username is already taken')) {
        toast.error('Tên người dùng này đã tồn tại. Vui lòng chọn tên khác.');
      } else if (message) {
        toast.error(message);
      } else if (status === 400) {
        toast.error('Thông tin đăng ký không hợp lệ. Vui lòng kiểm tra lại.');
      } else {
        toast.error('Đã xảy ra lỗi. Vui lòng thử lại sau.');
      }
    }
  };

  return (
    <AuthLayout
      title="Tạo Tài Khoản"
      description="Điền thông tin bên dưới để bắt đầu sử dụng AI RAG Chatbot."
    >
      <motion.form
        id="register-form"
        onSubmit={handleSubmit(onSubmit)}
        variants={formVariants}
        initial="hidden"
        animate="visible"
        className="space-y-5"
        noValidate
      >
        {/* Username field */}
        <motion.div custom={0} variants={fieldVariants} initial="hidden" animate="visible">
          <label
            htmlFor="register-username"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Tên người dùng
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              id="register-username"
              type="text"
              placeholder="Tên hiển thị của bạn"
              autoComplete="username"
              {...register('username')}
              className={`pl-10 bg-white/80 dark:bg-slate-700/60 border-slate-200 dark:border-slate-600 focus-visible:ring-indigo-500 focus-visible:border-indigo-400 transition-colors ${
                errors.username ? 'border-red-400 dark:border-red-500 focus-visible:ring-red-400' : ''
              }`}
            />
          </div>
          {errors.username && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mt-1.5 text-xs text-red-500 dark:text-red-400"
            >
              {errors.username.message}
            </motion.p>
          )}
        </motion.div>

        {/* Email field */}
        <motion.div custom={1} variants={fieldVariants} initial="hidden" animate="visible">
          <label
            htmlFor="register-email"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              id="register-email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              {...register('email')}
              className={`pl-10 bg-white/80 dark:bg-slate-700/60 border-slate-200 dark:border-slate-600 focus-visible:ring-indigo-500 focus-visible:border-indigo-400 transition-colors ${
                errors.email ? 'border-red-400 dark:border-red-500 focus-visible:ring-red-400' : ''
              }`}
            />
          </div>
          {errors.email && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mt-1.5 text-xs text-red-500 dark:text-red-400"
            >
              {errors.email.message}
            </motion.p>
          )}
        </motion.div>

        {/* Password field */}
        <motion.div custom={2} variants={fieldVariants} initial="hidden" animate="visible">
          <label
            htmlFor="register-password"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Mật khẩu
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Ít nhất 6 ký tự"
              autoComplete="new-password"
              {...register('password')}
              className={`pl-10 pr-10 bg-white/80 dark:bg-slate-700/60 border-slate-200 dark:border-slate-600 focus-visible:ring-indigo-500 focus-visible:border-indigo-400 transition-colors ${
                errors.password
                  ? 'border-red-400 dark:border-red-500 focus-visible:ring-red-400'
                  : ''
              }`}
            />
            <button
              type="button"
              id="register-toggle-password-visibility"
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mt-1.5 text-xs text-red-500 dark:text-red-400"
            >
              {errors.password.message}
            </motion.p>
          )}
        </motion.div>

        {/* Submit button */}
        <motion.div custom={3} variants={fieldVariants} initial="hidden" animate="visible">
          <Button
            id="register-submit-btn"
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white font-semibold shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/50 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Đang tạo tài khoản...
              </>
            ) : (
              <>
                <UserPlus className="mr-2 h-4 w-4" />
                Đăng Ký Tài Khoản
              </>
            )}
          </Button>
        </motion.div>

        {/* Login link */}
        <motion.div
          custom={4}
          variants={fieldVariants}
          initial="hidden"
          animate="visible"
          className="text-center"
        >
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Đã có tài khoản?{' '}
            <Link
              to="/login"
              className="font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 underline-offset-4 hover:underline transition-colors"
            >
              Đăng nhập
            </Link>
          </p>
        </motion.div>
      </motion.form>
    </AuthLayout>
  );
}
