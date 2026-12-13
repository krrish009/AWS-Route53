"use client";
import { useParams } from "next/navigation";
import RecordForm from "../../../../components/records/RecordForm";

export default function CreateRecordPage(){
  const {id}=useParams<{id:string}>();
  return <RecordForm zoneId={id}/>;
}
