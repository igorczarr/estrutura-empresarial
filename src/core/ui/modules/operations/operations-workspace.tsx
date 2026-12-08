"use client";

import { useState } from "react";
import { Tabs } from "@/core/ui/primitives/tabs";
import type {
  ProjectClientOptionDto,
  ProjectListItemDto,
  ProjectTemplateDto,
} from "./operations-types";
import { ProjectsPanel } from "./projects-panel";
import { ServicesPanel, type ServiceDto } from "./services-panel";
import {
  TasksPanel,
  type MemberOptionDto,
  type TaskDto,
} from "./tasks-panel";
import { TemplatesPanel } from "./templates-panel";

interface OperationsWorkspaceProps {
  tasks: TaskDto[];
  services: ServiceDto[];
  members: MemberOptionDto[];
  projects: ProjectListItemDto[];
  templates: ProjectTemplateDto[];
  clients: ProjectClientOptionDto[];
  canWriteTasks: boolean;
  canAssignAll: boolean;
  canReadServices: boolean;
  canWriteServices: boolean;
  canReadProjects: boolean;
  canWriteProjects: boolean;
  prefill?: {
    openProjectForm?: boolean;
    clientId?: string;
    title?: string;
  };
}

export function OperationsWorkspace({
  tasks,
  services,
  members,
  projects,
  templates,
  clients,
  canWriteTasks,
  canAssignAll,
  canReadServices,
  canWriteServices,
  canReadProjects,
  canWriteProjects,
  prefill,
}: OperationsWorkspaceProps) {
  const [tab, setTab] = useState<
    "projects" | "tasks" | "templates" | "services"
  >(
    prefill?.openProjectForm && canReadProjects
      ? "projects"
      : canReadProjects
        ? "projects"
        : "tasks",
  );

  const tabItems = [
    ...(canReadProjects
      ? [{ id: "projects" as const, label: "Projetos", badge: projects.length }]
      : []),
    { id: "tasks" as const, label: "Tarefas", badge: tasks.length },
    ...(canReadProjects
      ? [{ id: "templates" as const, label: "Templates", badge: templates.length }]
      : []),
    ...(canReadServices
      ? [
          {
            id: "services" as const,
            label: "Catalogo de Servicos",
            badge: services.length,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
          Operacao · Projetos, Templates & Entregas
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
          Projetos & Servicos
        </h1>
      </div>

      <Tabs active={tab} onChange={setTab} items={tabItems} />

      {tab === "projects" && canReadProjects ? (
        <ProjectsPanel
          projects={projects}
          clients={clients}
          services={services}
          templates={templates}
          members={members}
          canWrite={canWriteProjects}
          prefill={prefill}
        />
      ) : null}

      {tab === "tasks" ? (
        <TasksPanel
          tasks={tasks}
          members={members}
          canWrite={canWriteTasks}
          canAssignAll={canAssignAll}
        />
      ) : null}

      {tab === "templates" && canReadProjects ? (
        <TemplatesPanel
          templates={templates}
          services={services}
          canWrite={canWriteProjects}
        />
      ) : null}

      {tab === "services" && canReadServices ? (
        <ServicesPanel services={services} canWrite={canWriteServices} />
      ) : null}
    </div>
  );
}
