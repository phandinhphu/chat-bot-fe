import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Eye, EyeOff, Loader2, Mail, Lock, LogIn } from 'lucide-react';
import { motion } from 'framer-motion';

import AuthLayout from '../components/auth/AuthLayout';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { loginSchema } from '../utils/validators';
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
    transition: { delay: i * 0.08, duration: 0.35, ease: 'easeOut' },
  }),
};

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    try {
      const response = await authApi.login(values);
      login(response);
      toast.success('Đăng nhập thành công! Chào mừng bạn trở lại 👋');
      navigate('/', { replace: true });
    } catch (err) {
      const status = err?.response?.status;
      const message = err?.response?.data?.message;

      if (status === 401) {
        toast.error('Email hoặc mật khẩu không đúng');
      } else if (message) {
        toast.error(message);
      } else {
        toast.error('Đã xảy ra lỗi. Vui lòng thử lại sau.');
      }
    }
  };

  return (
    <AuthLayout
      title="Đăng Nhập"
      description="Chào mừng bạn trở lại! Nhập thông tin tài khoản để tiếp tục."
    >
      <motion.form
        id="login-form"
        onSubmit={handleSubmit(onSubmit)}
        variants={formVariants}
        initial="hidden"
        animate="visible"
        className="space-y-5"
        noValidate
      >
        {/* Email field */}
        <motion.div custom={0} variants={fieldVariants} initial="hidden" animate="visible">
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              id="login-email"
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
        <motion.div custom={1} variants={fieldVariants} initial="hidden" animate="visible">
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Mật khẩu
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              autoComplete="current-password"
              {...register('password')}
              className={`pl-10 pr-10 bg-white/80 dark:bg-slate-700/60 border-slate-200 dark:border-slate-600 focus-visible:ring-indigo-500 focus-visible:border-indigo-400 transition-colors ${
                errors.password
                  ? 'border-red-400 dark:border-red-500 focus-visible:ring-red-400'
                  : ''
              }`}
            />
            <button
              type="button"
              id="toggle-password-visibility"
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
        <motion.div custom={2} variants={fieldVariants} initial="hidden" animate="visible">
          <Button
            id="login-submit-btn"
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white font-semibold shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/50 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Đang xử lý...
              </>
            ) : (
              <>
                <LogIn className="mr-2 h-4 w-4" />
                Đăng Nhập
              </>
            )}
          </Button>
        </motion.div>

        {/* Divider + register link */}
        <motion.div
          custom={3}
          variants={fieldVariants}
          initial="hidden"
          animate="visible"
          className="text-center"
        >
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Chưa có tài khoản?{' '}
            <Link
              to="/register"
              className="font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 underline-offset-4 hover:underline transition-colors"
            >
              Đăng ký ngay
            </Link>
          </p>
        </motion.div>
      </motion.form>
    </AuthLayout>
  );
}
