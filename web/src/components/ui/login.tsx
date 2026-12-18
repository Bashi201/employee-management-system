import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { MotionConfig, motion } from 'framer-motion';
import { CircleAlert, CircleCheck, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';

const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Please enter your email address.')
    .pipe(z.email('Please enter a valid email address.')),
  // No length rule here: it would lock out accounts that already exist
  password: z.string().min(1, 'Please enter your password.'),
  confirmPassword: z.string(),
  rememberMe: z.boolean(),
});

const registerSchema = signInSchema
  .extend({
    password: z
      .string()
      .min(1, 'Please enter your password.')
      .min(6, 'Password must be at least 6 characters long.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export type AuthFormValues = z.infer<typeof signInSchema>;
export type AuthMode = 'login' | 'register';

interface AuthFormSplitScreenProps {
  logo: React.ReactNode;
  title: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  /** Content shown over the image */
  panel?: React.ReactNode;
  /** Decoration shown behind the form */
  background?: React.ReactNode;
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onSubmit: (data: AuthFormValues) => Promise<void>;
  onForgotPassword: (email: string) => Promise<void>;
  error?: string | null;
  notice?: string | null;
  disabled?: boolean;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1 },
};

/** Responsive split-screen sign-in / registration form. The image panel is hidden on small screens. */
export function AuthFormSplitScreen({
  logo,
  title,
  description,
  imageSrc,
  imageAlt,
  panel,
  background,
  mode,
  onModeChange,
  onSubmit,
  onForgotPassword,
  error,
  notice,
  disabled = false,
}: AuthFormSplitScreenProps) {
  const isRegister = mode === 'register';
  const [showPassword, setShowPassword] = React.useState(false);
  const [sendingReset, setSendingReset] = React.useState(false);

  const form = useForm<AuthFormValues>({
    resolver: zodResolver(isRegister ? registerSchema : signInSchema),
    defaultValues: { email: '', password: '', confirmPassword: '', rememberMe: true },
  });
  const { isSubmitting } = form.formState;
  const busy = isSubmitting || sendingReset;

  const handleModeSwitch = () => {
    form.clearErrors();
    form.setValue('confirmPassword', '');
    onModeChange(isRegister ? 'login' : 'register');
  };

  const handleForgotPassword = async () => {
    if (!(await form.trigger('email', { shouldFocus: true }))) return;
    setSendingReset(true);
    try {
      await onForgotPassword(form.getValues('email').trim());
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen w-full bg-background text-foreground">
        <main className="relative isolate flex w-full flex-col items-center justify-center p-4 [--muted-foreground:var(--color-text-secondary)] sm:p-8 md:w-1/2">
          {background}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="flex w-full max-w-[30rem] flex-col gap-6 rounded-2xl border border-white bg-white/85 p-6 shadow-[0_1px_2px_rgb(15_41_66/0.06),0_24px_60px_-16px_rgb(15_41_66/0.28)] sm:p-10"
          >
            <motion.div variants={itemVariants} className="border-b border-primary/10 pb-6">
              {logo}
            </motion.div>

            <motion.div variants={itemVariants} className="flex flex-col gap-1">
              <h1 className="text-3xl tracking-tight">{title}</h1>
              <p className="text-sm text-muted-foreground">{description}</p>
            </motion.div>

            {error && (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            {notice && (
              <Alert role="status">
                <CircleCheck />
                <AlertDescription>{notice}</AlertDescription>
              </Alert>
            )}

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
                <motion.div variants={itemVariants}>
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email Address</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            className="h-10 bg-background"
                            placeholder="hr.admin@company.com"
                            autoComplete="email"
                            {...field}
                            disabled={busy}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </motion.div>

                <motion.div variants={itemVariants}>
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password</FormLabel>
                        <div className="relative">
                          <FormControl>
                            <Input
                              type={showPassword ? 'text' : 'password'}
                              className="h-10 bg-background pr-10"
                              placeholder={isRegister ? 'Minimum 6 characters' : 'Enter your password'}
                              autoComplete={isRegister ? 'new-password' : 'current-password'}
                              {...field}
                              disabled={busy}
                            />
                          </FormControl>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
                            onClick={() => setShowPassword((visible) => !visible)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            disabled={busy}
                          >
                            {showPassword ? <EyeOff /> : <Eye />}
                          </Button>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </motion.div>

                {isRegister ? (
                  <FormField
                    control={form.control}
                    name="confirmPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Confirm Password</FormLabel>
                        <FormControl>
                          <Input
                            type={showPassword ? 'text' : 'password'}
                            className="h-10 bg-background"
                            placeholder="Re-enter your password"
                            autoComplete="new-password"
                            {...field}
                            disabled={busy}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ) : (
                  <motion.div variants={itemVariants} className="flex items-center justify-between">
                    <FormField
                      control={form.control}
                      name="rememberMe"
                      render={({ field }) => (
                        <FormItem className="flex items-center gap-2">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={(checked) => field.onChange(checked === true)}
                              disabled={busy}
                            />
                          </FormControl>
                          <FormLabel className="font-normal">Remember Me</FormLabel>
                        </FormItem>
                      )}
                    />
                    <Button
                      type="button"
                      variant="link"
                      className="h-auto p-0"
                      onClick={handleForgotPassword}
                      disabled={busy || disabled}
                    >
                      {sendingReset ? 'Sending...' : 'Forgotten Password'}
                    </Button>
                  </motion.div>
                )}

                <motion.div variants={itemVariants}>
                  <Button type="submit" size="lg" className="w-full" disabled={busy || disabled}>
                    {isSubmitting && <Loader2 className="animate-spin" />}
                    {isRegister
                      ? isSubmitting
                        ? 'Creating Account...'
                        : 'Create Account'
                      : isSubmitting
                        ? 'Signing In...'
                        : 'Sign In'}
                  </Button>
                </motion.div>
              </form>
            </Form>

            <motion.p
              variants={itemVariants}
              className="text-center text-sm text-muted-foreground"
            >
              {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
              <Button
                type="button"
                variant="link"
                className="h-auto p-0"
                onClick={handleModeSwitch}
                disabled={busy}
              >
                {isRegister ? 'Sign in' : 'Create one here'}
              </Button>
            </motion.p>
          </motion.div>
        </main>

        <aside className="relative hidden w-1/2 md:block">
          {/* Lazy loading also skips the download on phones, where the panel is hidden */}
          <img
            src={imageSrc}
            alt={imageAlt}
            loading="lazy"
            className="absolute inset-0 size-full object-cover"
          />
          {panel}
        </aside>
      </div>
    </MotionConfig>
  );
}
