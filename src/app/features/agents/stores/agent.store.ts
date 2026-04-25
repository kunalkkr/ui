import { computed, inject } from '@angular/core';
import { signalStore, withState, withMethods, withComputed, patchState } from '@ngrx/signals';
import { AgentsService } from '../services/agents.service';
import { AgentStatus, AgentPageResponse, AgentMetricSummary, AgentCommandResponse } from '../../../core/models';

interface AgentState {
  agents: AgentStatus[];
  selectedAgent: AgentStatus | null;
  metricSummary: AgentMetricSummary | null;
  commands: AgentCommandResponse[];
  totalElements: number;
  page: number;
  size: number;
  loading: boolean;
  error: string | null;
  filterEnvironment: string | null;
  filterRole: string | null;
  commandsPage: number;
  commandsSize: number;
  commandsTotalElements: number;
  commandsLoading: boolean;
}

const initialState: AgentState = {
  agents: [],
  selectedAgent: null,
  metricSummary: null,
  commands: [],
  totalElements: 0,
  page: 0,
  size: 20,
  loading: false,
  error: null,
  filterEnvironment: null,
  filterRole: null,
  commandsPage: 0,
  commandsSize: 20,
  commandsTotalElements: 0,
  commandsLoading: false,
};

export const AgentStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed(store => ({
    onlineCount: computed(() => store.agents().filter(a => a.status === 'ONLINE').length),
    offlineCount: computed(() => store.agents().filter(a => a.status === 'OFFLINE').length),
    degradedCount: computed(() => store.agents().filter(a => a.status === 'DEGRADED').length),
    totalCount: computed(() => store.agents().length),
    avgHealthScore: computed(() => {
      const agents = store.agents();
      if (agents.length === 0) return 0;
      return Math.round(agents.reduce((sum, a) => sum + a.healthScore, 0) / agents.length);
    }),
  })),
  withMethods((store, agentsService = inject(AgentsService)) => ({
    loadAgents(): void {
      patchState(store, { loading: true, error: null });
      agentsService.getStatus(
        store.filterEnvironment() ?? undefined,
        store.filterRole() ?? undefined,
      ).subscribe({
        next: agents => patchState(store, { agents, totalElements: agents.length, loading: false }),
        error: err => patchState(store, { loading: false, error: err.message }),
      });
    },

    setFilters(environment: string | null, role: string | null): void {
      patchState(store, { filterEnvironment: environment, filterRole: role, page: 0 });
    },

    setPage(page: number): void {
      patchState(store, { page });
    },

    selectAgent(agent: AgentStatus): void {
      patchState(store, { selectedAgent: agent });
    },

    updateAgentInList(updated: AgentStatus): void {
      const agents = store.agents().map(a => a.oid === updated.oid ? updated : a);
      patchState(store, { agents, selectedAgent: updated });
    },

    removeAgentFromList(agentId: string): void {
      const agents = store.agents().filter(a => a.oid !== agentId);
      patchState(store, { agents, selectedAgent: null });
    },

    loadMetricSummary(agentId: string): void {
      agentsService.getMetricSummary(agentId).subscribe({
        next: summary => patchState(store, { metricSummary: summary }),
      });
    },

    loadCommands(agentId: string): void {
      patchState(store, { commandsLoading: true });
      agentsService.getCommandsPaginated(agentId, store.commandsPage(), store.commandsSize()).subscribe({
        next: response => patchState(store, {
          commands: response.commands,
          commandsPage: response.page,
          commandsTotalElements: response.totalElements,
          commandsLoading: false,
        }),
        error: () => patchState(store, { commandsLoading: false }),
      });
    },

    setCommandsPage(page: number): void {
      patchState(store, { commandsPage: page });
    },

    setCommandsSize(size: number): void {
      patchState(store, { commandsSize: size, commandsPage: 0 });
    },

    resetCommandsPagination(): void {
      patchState(store, { commandsPage: 0 });
    },
  })),
);
