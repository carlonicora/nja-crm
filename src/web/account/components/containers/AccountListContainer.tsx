"use client";

import { CrmModules } from "../../../crm.registry";
import AccountList from "../lists/AccountList";
import { RoundPageContainer } from "@carlonicora/nextjs-jsonapi/components";

type AccountListContainerProps = {
  role?: string;
};

function AccountListContainerInternal({ role }: AccountListContainerProps) {
  return (
    <RoundPageContainer module={CrmModules.Account} fullWidth>
      <AccountList fullWidth role={role} />
    </RoundPageContainer>
  );
}

export default function AccountListContainer({ role }: AccountListContainerProps) {
  return <AccountListContainerInternal role={role} />;
}
