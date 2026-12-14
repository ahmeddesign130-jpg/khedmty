import { redirect } from "next/navigation";
export default function RegisterPage(){redirect("/login?error=staff_only");}