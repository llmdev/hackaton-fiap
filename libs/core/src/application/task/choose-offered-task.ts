import { DomainError } from '../../domain/shared/domain-error.ts';
import { type Choice, chooseTask } from '../../domain/task/choice.ts';
import type { ChoiceRepository } from './ports.ts';

export interface ChooseOfferedTaskCommand {
  readonly childId: string;
  readonly choiceId: string;
  readonly taskId: string;
}

export interface ChooseOfferedTaskDeps {
  readonly choices: ChoiceRepository;
}

/** A criança escolhe uma das Tarefas oferecidas: só ela vira Ocorrência no dia. */
export async function chooseOfferedTask(deps: ChooseOfferedTaskDeps, command: ChooseOfferedTaskCommand): Promise<Choice> {
  const choice = await deps.choices.findById(command.choiceId);
  if (!choice || choice.childId !== command.childId) {
    throw new DomainError('choice.not-found', 'Escolha não encontrada.');
  }
  const chosen = chooseTask(choice, command.taskId);
  await deps.choices.save(chosen);
  return chosen;
}
