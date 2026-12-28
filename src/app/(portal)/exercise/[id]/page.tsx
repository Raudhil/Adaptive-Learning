import { notFound,redirect } from "next/navigation";
import { pageUser } from "@/lib/auth";
import { getExercises } from "@/lib/content";
import { assignment,hasPretest } from "@/lib/learning";
import { Workspace } from "@/components/workspace";
export default async function Page({params}:{params:Promise<{id:string}>}){
 const user=await pageUser(["student"]);if(!await hasPretest(user.id))redirect("/pretest");
 const {id}=await params,exercise=(await getExercises()).find(e=>e.id===id);if(!exercise)notFound();
 if(!await assignment(user.id,id))redirect(`/learn/${exercise.kcs[0].id}`);
 return <Workspace userId={user.id} exercise={{...exercise,tests:exercise.analysis?exercise.tests.map(t=>({...t,script:""})):exercise.tests,hints:exercise.hints.map(()=>"")}}/>;
}
