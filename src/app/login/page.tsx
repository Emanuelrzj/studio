
'use client';

import * as React from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, GoogleAuthProvider, signInWithRedirect, updateProfile } from 'firebase/auth';
import { auth, firebaseEnabled } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Loader2, Mail, KeyRound, User } from 'lucide-react';
import { validateRegistration, createFinalUserProfile } from './actions';
import { usernameSchema } from '@/lib/types';

const loginSchema = z.object({
  email: z.string().email({ message: 'Por favor, introduce un correo válido.' }),
  password: z.string().min(1, { message: 'La contraseña no puede estar vacía.' }),
});

const registerSchema = z.object({
  username: usernameSchema,
  email: z.string().email({ message: 'Por favor, introduce un correo válido.' }),
  password: z.string().min(6, { message: 'La contraseña debe tener al menos 6 caracteres.' }),
});

type LoginFormValues = z.infer<typeof loginSchema>;
type RegisterFormValues = z.infer<typeof registerSchema>;

const GoogleIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}><title>Google</title><path d="M12.48 10.92v3.28h7.84c-.24 1.84-.85 3.18-1.73 4.1-1.02 1.08-2.58 1.98-4.48 1.98-3.52 0-6.43-2.88-6.43-6.43s2.91-6.43 6.43-6.43c1.93 0 3.26.74 4.18 1.62l2.54-2.54C18.27 1.99 15.64 1 12.48 1 5.88 1 1 5.88 1 12.48s4.88 11.48 11.48 11.48c6.48 0 11.02-4.56 11.02-11.02 0-1.24-.12-2.34-.36-3.48z"/></svg>
);

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState('login');

  const loginForm = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) });
  const registerForm = useForm<RegisterFormValues>({ resolver: zodResolver(registerSchema) });

  const handleAuthError = (error: any, context: string) => {
    let description = 'Ocurrió un error inesperado.';

    // This handles both strings from our custom validation and Firebase error objects
    if (typeof error.message === 'string') {
        switch (error.code) { // Firebase specific error codes
          case 'auth/invalid-credential':
          case 'auth/user-not-found':
          case 'auth/wrong-password':
            description = 'El correo electrónico o la contraseña son incorrectos.';
            break;
          case 'auth/email-already-in-use':
            description = 'Este correo electrónico ya está registrado. Intenta iniciar sesión.';
            break;
          case 'auth/weak-password':
            description = 'La contraseña es demasiado débil (mínimo 6 caracteres).';
            break;
          case 'auth/invalid-email':
            description = 'El formato del correo electrónico no es válido.';
            break;
          default:
            // This will catch our custom server messages like "Username already taken"
            description = error.message;
        }
    }

    toast({
      variant: 'destructive',
      title: `Error de ${context}`,
      description: description,
    });
  };

  const handleLogin: SubmitHandler<LoginFormValues> = async (data) => {
    if (!firebaseEnabled || !auth) return showFirebaseNotConfiguredToast();
    setIsLoading(true);
    try {
      await signInWithEmailAndPassword(auth, data.email, data.password);
      toast({ title: '¡Bienvenido de nuevo!' });
      router.push('/foro');
    } catch (error: any) {
      handleAuthError(error, 'inicio de sesión');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister: SubmitHandler<RegisterFormValues> = async (data) => {
    if (!firebaseEnabled || !auth) return showFirebaseNotConfiguredToast();
    setIsLoading(true);
    
    try {
        // Step 1: Validate username and email against our DB
        const validationResult = await validateRegistration(data.username, data.email);
        if (!validationResult.success) {
            handleAuthError({ message: validationResult.error }, 'registro');
            setIsLoading(false);
            return;
        }

        // Step 2: Create user in Firebase Authentication
        const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
        const user = userCredential.user;

        // Step 3: Update Firebase Auth profile displayName
        await updateProfile(user, { displayName: data.username });
        
        // Step 4: Create the final user profile in our Firestore DB
        const profileCreationResult = await createFinalUserProfile(user.uid, data.username, user.email, user.photoURL);
        if (!profileCreationResult.success) {
            // This is a rare edge case. The user is created in Auth but not in our DB.
            handleAuthError({ message: profileCreationResult.error }, 'creación de perfil');
            setIsLoading(false);
            return;
        }

        toast({ title: '¡Registro exitoso!', description: 'Tu cuenta ha sido creada.' });
        router.push('/foro');

    } catch (error: any) {
      // This will now only catch errors from Firebase Authentication.
      handleAuthError(error, 'registro');
    } finally {
      setIsLoading(false);
    }
  };


  const handleGoogleSignIn = async () => {
    if (!firebaseEnabled || !auth) return showFirebaseNotConfiguredToast();
    setIsLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      await signInWithRedirect(auth, provider);
    } catch (error: any) {
      handleAuthError(error, 'inicio de sesión con Google');
      setIsLoading(false);
    }
  };

  const showFirebaseNotConfiguredToast = () => {
    toast({
      variant: 'destructive',
      title: 'Firebase no configurado',
      description: 'Añade tus credenciales de Firebase para habilitar el inicio de sesión.',
    });
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-16rem)]">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">Bienvenido a SegundoTiempo</CardTitle>
          <CardDescription>Inicia sesión o crea una cuenta para unirte a la comunidad.</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Iniciar Sesión</TabsTrigger>
              <TabsTrigger value="register">Registrarse</TabsTrigger>
            </TabsList>
            <TabsContent value="login">
              <form onSubmit={loginForm.handleSubmit(handleLogin)} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="login-email">Correo Electrónico</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input id="login-email" type="email" placeholder="tu@correo.com" {...loginForm.register('email')} className="pl-10" />
                    {loginForm.formState.errors.email && <p className="text-destructive text-sm mt-1">{loginForm.formState.errors.email.message}</p>}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="login-password">Contraseña</Label>
                  <div className="relative">
                    <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input id="login-password" type="password" placeholder="********" {...loginForm.register('password')} className="pl-10" />
                    {loginForm.formState.errors.password && <p className="text-destructive text-sm mt-1">{loginForm.formState.errors.password.message}</p>}
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? <Loader2 className="animate-spin" /> : 'Iniciar Sesión'}
                </Button>
              </form>
            </TabsContent>
            <TabsContent value="register">
              <form onSubmit={registerForm.handleSubmit(handleRegister)} className="space-y-4 pt-4">
                 <div className="space-y-2">
                    <Label htmlFor="register-username">Nombre de usuario</Label>
                    <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input id="register-username" type="text" placeholder="tu_usuario_unico" {...registerForm.register('username')} className="pl-10" />
                        {registerForm.formState.errors.username && <p className="text-destructive text-sm mt-1">{registerForm.formState.errors.username.message}</p>}
                    </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="register-email">Correo Electrónico</Label>
                   <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input id="register-email" type="email" placeholder="tu@correo.com" {...registerForm.register('email')} className="pl-10" />
                    {registerForm.formState.errors.email && <p className="text-destructive text-sm mt-1">{registerForm.formState.errors.email.message}</p>}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="register-password">Contraseña</Label>
                  <div className="relative">
                    <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input id="register-password" type="password" placeholder="Mínimo 6 caracteres" {...registerForm.register('password')} className="pl-10" />
                    {registerForm.formState.errors.password && <p className="text-destructive text-sm mt-1">{registerForm.formState.errors.password.message}</p>}
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? <Loader2 className="animate-spin" /> : 'Crear Cuenta'}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t"></span>
            </div>
            <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">O continúa con</span>
            </div>
          </div>
          
          <Button variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={isLoading}>
            {isLoading ? <Loader2 className="animate-spin" /> : <><GoogleIcon className="mr-2 h-5 w-5" /> Google</>}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
