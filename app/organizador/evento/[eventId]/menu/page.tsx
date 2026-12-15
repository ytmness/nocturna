"use client";

import { useParams } from "next/navigation";
import { MenuAdminView } from "@/components/bar/admin/MenuAdminView";

export default function OrganizadorMenuPage() {
  const params = useParams();
  const eventId = String(params.eventId);

  return <MenuAdminView eventId={eventId} />;
}