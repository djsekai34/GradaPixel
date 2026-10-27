import { useQuery } from "@tanstack/react-query"
import { fetchRoster, fetchSavedLineups, fetchTeams } from "@/lib/lineup-store"

export function useTeams() {
  return useQuery({ queryKey: ["lineup-teams"], queryFn: fetchTeams })
}

export function useRoster(teamId: string) {
  return useQuery({
    queryKey: ["lineup-roster", teamId],
    queryFn: () => fetchRoster(teamId),
    enabled: teamId !== "",
  })
}

export function useSavedLineups() {
  return useQuery({ queryKey: ["saved-lineups"], queryFn: fetchSavedLineups })
}