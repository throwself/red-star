import { createFileRoute } from "@tanstack/react-router";
import { IndustryApp } from "@/components/industry-app";

export const Route = createFileRoute("/")({ component: IndustryApp });
