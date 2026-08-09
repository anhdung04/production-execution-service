import { RequestContext } from '~/@core/context';
import { KEY_SESSION_CONTEXT } from '~/common/constants';
import { AuthenticatedActor } from './auth.types';

export function setAuthenticatedActor(actor: AuthenticatedActor): void {
  RequestContext.setAttribute(
    KEY_SESSION_CONTEXT.AUTHENTICATED_ACTOR,
    actor,
  );
}

export function getAuthenticatedActor(): AuthenticatedActor {
  return (
    RequestContext.getAttribute<AuthenticatedActor>(
      KEY_SESSION_CONTEXT.AUTHENTICATED_ACTOR,
    ) ?? {
      type: 'SYSTEM',
      id: 'SYSTEM',
      sourceSystem: 'MES',
    }
  );
}
