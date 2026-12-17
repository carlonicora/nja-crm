"use client";

import { CrmModules } from "../../../crm.registry";
import {
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  FormFieldWrapper,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@carlonicora/nextjs-jsonapi/components";
import { ContactDetailInterface } from "../../data/ContactDetailInterface";
import { ContactDetailService } from "../../data/ContactDetailService";
import { DataListRetriever, useDataListRetriever } from "@carlonicora/nextjs-jsonapi/client";
import { useDebounce } from "@carlonicora/nextjs-jsonapi/client";

import { ChevronsUpDown, Loader2, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";

type ContactDetailSelectorProps = {
  id: string;
  form: any;
  label?: string;
  placeholder?: string;
  onChange?: (contactDetail?: ContactDetailInterface) => void;
  isRequired?: boolean;
};

export default function ContactDetailSelector({
  id,
  form,
  label,
  placeholder,
  onChange,
  isRequired = false,
}: ContactDetailSelectorProps) {
  const t = useTranslations();

  const [open, setOpen] = useState<boolean>(false);

  const searchTermRef = useRef<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");

  const [isSearching, setIsSearching] = useState<boolean>(false);

  const data: DataListRetriever<ContactDetailInterface> = useDataListRetriever({
    retriever: (params) => {
      return ContactDetailService.findMany(params);
    },
    retrieverParams: {},
    module: CrmModules.ContactDetail,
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

  const setContactDetail = (contactDetail?: ContactDetailInterface) => {
    if (onChange) onChange(contactDetail);
    if (!contactDetail) {
      form.setValue(id, undefined, { shouldDirty: true });
      setOpen(false);
      return;
    }

    form.setValue(id, { id: contactDetail.id, name: contactDetail.id }, { shouldDirty: true });
    setOpen(false);

    setTimeout(() => {
      setOpen(false);
    }, 0);
  };

  return (
    <div className="flex w-full flex-col">
      <FormFieldWrapper form={form} name={id} label={label} isRequired={isRequired}>
        {(field) => (
          <Popover open={open} onOpenChange={setOpen} modal={true}>
            <div className="flex w-full flex-row items-center justify-between">
              <PopoverTrigger
                className="w-full"
                render={
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className="h-auto min-h-10 w-full justify-between px-3 py-2"
                  />
                }
              >
                <span className={field.value ? "" : "text-muted-foreground"}>
                  {field.value?.name ??
                    placeholder ??
                    t(`generic.search.placeholder`, { type: t(`entities.contactdetails`, { count: 1 }) })}
                </span>
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </PopoverTrigger>
              {field.value && (
                <XIcon
                  className="text-muted-foreground hover:text-destructive ml-2 h-5 w-5 cursor-pointer"
                  onClick={() => setContactDetail()}
                />
              )}
            </div>
            <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
              <Command shouldFilter={false}>
                <CommandInput
                  placeholder={t(`generic.search.placeholder`, { type: t(`entities.contactdetails`, { count: 1 }) })}
                  value={searchTerm}
                  onValueChange={setSearchTerm}
                />
                <CommandList>
                  {isSearching && (
                    <div className="flex items-center justify-center py-6">
                      <Loader2 className="text-muted-foreground h-4 w-4 animate-spin" />
                    </div>
                  )}
                  {!isSearching && data.data && data.data.length === 0 && (
                    <CommandEmpty>{t(`generic.search.no_results`)}</CommandEmpty>
                  )}
                  {!isSearching && data.data && data.data.length > 0 && (
                    <CommandGroup>
                      {(data.data as ContactDetailInterface[]).map((contactDetail: ContactDetailInterface) => (
                        <CommandItem
                          key={contactDetail.id}
                          value={contactDetail.id}
                          onSelect={() => setContactDetail(contactDetail)}
                          className="hover:bg-muted data-selected:hover:bg-muted bg-transparent data-selected:bg-transparent cursor-pointer"
                        >
                          {contactDetail.id}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        )}
      </FormFieldWrapper>
    </div>
  );
}
