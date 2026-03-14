import { redirect } from "next/navigation";

export default function LandingPage() {
  // 直接重定向到主页，不需要登录
  redirect("/home");
}
