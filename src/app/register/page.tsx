import AuthForm from "@/components/AuthForm";
import { registerAction } from "@/lib/actions/auth";

export const metadata = { title: "Create account · To-Do" };

export default function RegisterPage() {
  return <AuthForm mode="register" action={registerAction} />;
}
