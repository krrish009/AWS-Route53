"use client";
import { useParams } from "next/navigation";
import RecordForm from "../../../../../../components/records/RecordForm";

export default function EditRecordPage(){
  const {id,recordId}=useParams<{id:string;recordId:string}>();
  return <RecordForm zoneId={id} recordId={recordId}/>;
}
