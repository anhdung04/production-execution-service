import { RequestContext } from '~/@core/context';
import { KEY_SESSION_CONTEXT } from '~/common/constants';
import { AuthenticatedActor, ClientPrincipal } from './auth.types';

export function setAuthenticatedActor(actor: AuthenticatedActor): void {
  RequestContext.setAttribute(
    KEY_SESSION_CONTEXT.AUTHENTICATED_ACTOR,
    actor,
  );
}

export function setClientPrincipal(principal: ClientPrincipal): void {
  RequestContext.setAttribute(
    KEY_SESSION_CONTEXT.CLIENT_PRINCIPAL,
    principal,
  );
}

export function getClientPrincipal(): ClientPrincipal | undefined {
  return RequestContext.getAttribute<ClientPrincipal>(
    KEY_SESSION_CONTEXT.CLIENT_PRINCIPAL,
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
