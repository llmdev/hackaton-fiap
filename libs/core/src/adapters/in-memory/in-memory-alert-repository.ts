import type { AlertRepository, AlertStatusFilter } from '../../application/alerts/ports/alert-repository.ts';
import { type Alert, isAlertOpen } from '../../domain/alerts/entities/alert.ts';

/** Alertas em memória. `alerts` ajuda os testes. */
export class InMemoryAlertRepository implements AlertRepository {
  readonly alerts: Alert[] = [];

  async save(alert: Alert): Promise<void> {
    const index = this.alerts.findIndex((existing) => existing.id === alert.id);
    if (index === -1) this.alerts.push(alert);
    else this.alerts[index] = alert;
  }

  async findById(familyId: string, id: string): Promise<Alert | null> {
    return this.alerts.find((alert) => alert.familyId === familyId && alert.id === id) ?? null;
  }

  async findOpenBySubject(familyId: string, subjectKey: string): Promise<Alert | null> {
    return this.alerts.find((alert) => alert.familyId === familyId && alert.subjectKey === subjectKey && isAlertOpen(alert)) ?? null;
  }

  async listByFamily(familyId: string, status: AlertStatusFilter): Promise<Alert[]> {
    return this.alerts.filter((alert) => alert.familyId === familyId && (status === 'all' || isAlertOpen(alert)));
  }

  async countOpen(familyId: string): Promise<number> {
    return (await this.listByFamily(familyId, 'open')).length;
  }

  async deleteByChild(familyId: string, childId: string): Promise<void> {
    const kept = this.alerts.filter((alert) => alert.familyId !== familyId || alert.childId !== childId);
    this.alerts.splice(0, this.alerts.length, ...kept);
  }
}
