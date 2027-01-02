import { FaGithub } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { signIn } from "@/auth";
import { Button } from "@/components/ui/button";

const PROVIDERS = [
  { id: "github", label: "Continue with GitHub", icon: FaGithub },
  { id: "google", label: "Continue with Google", icon: FcGoogle },
];

export function SignInButtons({ returnTo }: { returnTo: string }) {
  return (
    <div className="grid gap-3">
      {PROVIDERS.map(({ id, label, icon: Icon }) => (
        <form
          key={id}
          action={async () => {
            "use server";
            await signIn(id, { redirectTo: returnTo });
          }}
        >
          <Button type="submit" variant="outline" size="lg" className="h-11 w-full text-base">
            <Icon className="size-5" />
            {label}
          </Button>
        </form>
      ))}
    </div>
  );
}
