import AuthForm from "@/components/AuthForm";

export const metadata = { title: "Sign in · Reconnect" };

export default function SignInPage() {
  return <AuthForm mode="signin" />;
}
