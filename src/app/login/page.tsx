import AuthForm from "@/components/AuthForm";
import { loginAction } from "@/lib/actions/auth";

export const metadata = { title: "Sign in · To-Do" };

export default function LoginPage() {
  return <AuthForm mode="login" action={loginAction} />;
}
