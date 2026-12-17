"use client";

import {
  Command,
  CommandItem,
  CommandList,
  FormFieldWrapper,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@carlonicora/nextjs-jsonapi/components";
import { OpportunityInterface } from "../../data/OpportunityInterface";
import { OpportunityService } from "../../data/OpportunityService";
import { DataListRetriever, useDataListRetriever } from "@carlonicora/nextjs-jsonapi/client";
import { useDebounce } from "@carlonicora/nextjs-jsonapi/client";

import { CircleX, RefreshCwIcon, SearchIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { CrmModules } from "../../../crm.registry";

type OpportunitySelectorProps = {
  id: string;
  form: any;
  label?: string;
  placeholder?: string;
  onChange?: (opportunity?: OpportunityInterface) => void;
  isRequired?: boolean;
  // Shows the value but cannot be opened or cleared (the library EntitySelector's disabled pattern).
  disabled?: boolean;
};

export default function OpportunitySelector({
  id,
  form,
  label,
  placeholder,
  onChange,
  isRequired = false,
  disabled = false,
}: OpportunitySelectorProps) {
  const t = useTranslations();

  const [open, setOpen] = useState<boolean>(false);

  const searchTermRef = useRef<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");

  const [isSearching, setIsSearching] = useState<boolean>(false);

  const data: DataListRetriever<OpportunityInterface> = useDataListRetriever({
    retriever: (params) => {
      return OpportunityService.findMany(params);
    },
    retrieverParams: {},
    module: CrmModules.Opportunity,
  });

  const search = useCallback(
    async (searchedTerm: string) => {
      try {
        if (searchedTerm === searchTermRef.current) return;
        setIsSearching(true);
        searchTermRef.current = searchedTerm;
        await data.search(searchedTerm);
      } finally {
        setIsSearching(false);
      }
    },
    [searchTermRef, data],
  );

  const updateSearchTerm = useDebounce(search, 500);

  useEffect(() => {
    setIsSearching(true);
    updateSearchTerm(searchTerm);
  }, [updateSearchTerm, searchTerm]);

  const setOpportunity = (opportunity?: OpportunityInterface) => {
    if (onChange) onChange(opportunity);
    if (!opportunity) {
      form.setValue(id, undefined, { shouldDirty: true });
      setOpen(false);
      return;
    }

    form.setValue(id, { id: opportunity.id, name: opportunity.name }, { shouldDirty: true });
    setOpen(false);

    setTimeout(() => {
      setOpen(false);
    }, 0);
  };

  return (
    <div className="flex w-full flex-col">
      <FormFieldWrapper form={form} name={id} label={label} isRequired={isRequired}>
        {(field) => (
          <Popover open={disabled ? false : open} onOpenChange={disabled ? undefined : setOpen} modal={true}>
            <div className="flex w-full flex-row items-center justify-between">
              <PopoverTrigger className="w-full" disabled={disabled}>
                <div
                  className={`flex w-full flex-row items-center justify-start rounded-md ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
                >
                  {field.value ? (
                    <div className="bg-input/20 dark:bg-input/30 border-input flex h-7 w-full flex-row items-center justify-start rounded-md border px-2 py-0.5 text-sm md:text-xs/relaxed">
                      <span>{field.value?.name ?? ""}</span>
                    </div>
                  ) : (
                    <div className="bg-input/20 dark:bg-input/30 border-input text-muted-foreground flex h-7 w-full flex-row items-center justify-start rounded-md border px-2 py-0.5 text-sm md:text-xs/relaxed">
                      {placeholder ??
                        t(`generic.search.placeholder`, { type: t(`entities.opportunities`, { count: 1 }) })}
                    </div>
                  )}
                </div>
              </PopoverTrigger>
              {field.value && !disabled && (
                <CircleX
                  className="text-muted hover:text-destructive ml-2 h-4 w-4 shrink-0 cursor-pointer"
                  onClick={() => setOpportunity()}
                />
              )}
            </div>
            <PopoverContent align="start" className="w-(--anchor-width)">
              <Command shouldFilter={false}>
                <div className="relative mb-2 w-full">
                  <SearchIcon className="text-muted-foreground absolute top-2.5 left-2.5 h-4 w-4" />
                  <Input
                    placeholder={t(`generic.search.placeholder`, { type: t(`entities.opportunities`, { count: 1 }) })}
                    type="text"
                    className="w-full pr-8 pl-8"
                    onChange={(e) => setSearchTerm(e.target.value)}
                    value={searchTerm}
                  />
                  {isSearching ? (
                    <RefreshCwIcon className="text-muted-foreground absolute top-2.5 right-2.5 h-4 w-4 animate-spin" />
                  ) : searchTermRef.current ? (
                    <XIcon
                      className={`absolute top-2.5 right-2.5 h-4 w-4 ${searchTermRef.current ? "cursor-pointer" : "text-muted-foreground"}`}
                      onClick={() => {
                        setSearchTerm("");
                        search("");
                      }}
                    />
                  ) : (
                    <></>
                  )}
                </div>
                <CommandList>
                  {data.data &&
                    data.data.length > 0 &&
                    (data.data as OpportunityInterface[]).map((opportunity: OpportunityInterface) => (
                      <CommandItem
                        className="cursor-pointer hover:bg-muted data-selected:hover:bg-muted bg-transparent data-selected:bg-transparent"
                        key={opportunity.id}
                        onSelect={() => setOpportunity(opportunity)}
                      >
                        {opportunity.name}
                      </CommandItem>
                    ))}
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        )}
      </FormFieldWrapper>
    </div>
  );
}
