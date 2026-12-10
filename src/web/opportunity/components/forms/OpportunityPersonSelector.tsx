"use client";

import {
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Input,
  RadioGroup,
  RadioGroupItem,
} from "@carlonicora/nextjs-jsonapi/components";
import { Popover, PopoverContent, PopoverTrigger } from "@carlonicora/nextjs-jsonapi/components";
import { useDebounce } from "@carlonicora/nextjs-jsonapi/client";
import { PersonInterface } from "../../../person/data/PersonInterface";
import { PersonService } from "../../../person/data/PersonService";
import { RefreshCwIcon, SearchIcon, Trash2Icon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type PersonEntry = {
  id: string;
  display_name: string;
  role?: string;
  is_primary: boolean;
};

type OpportunityPersonSelectorProps = {
  id: string;
  form: any;
  accountId?: string;
  label?: string;
  isRequired?: boolean;
  onCreateNew?: () => void;
};

export default function OpportunityPersonSelector({
  id,
  form,
  accountId,
  label,
  isRequired = false,
  onCreateNew,
}: OpportunityPersonSelectorProps) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const searchTermRef = useRef("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<PersonInterface[]>([]);

  const persons: PersonEntry[] = form.watch(id) ?? [];
  const selectedIds = useMemo(() => new Set(persons.map((p: PersonEntry) => p.id)), [persons]);

  const doSearch = useCallback(
    async (term: string) => {
      if (!accountId) return;
      if (term === searchTermRef.current) return;
      searchTermRef.current = term;
      setIsSearching(true);
      try {
        const results = await PersonService.findManyByAccount({
          accountId,
          search: term || undefined,
        });
        setSearchResults(results);
      } catch {
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    },
    [accountId],
  );

  const debouncedSearch = useDebounce(doSearch, 500);

  useEffect(() => {
    if (accountId && open) {
      setIsSearching(true);
      debouncedSearch(searchTerm);
    }
  }, [searchTerm, accountId, open, debouncedSearch]);

  // Reset search when popover opens — use sentinel to bypass dedup guard
  useEffect(() => {
    if (open && accountId) {
      setSearchTerm("");
      searchTermRef.current = "__force__";
      setIsSearching(true);
      doSearch("");
    }
  }, [open, accountId, doSearch]);

  const filteredResults = useMemo(
    () => searchResults.filter((p) => !selectedIds.has(p.id)),
    [searchResults, selectedIds],
  );

  const addPerson = useCallback(
    (person: PersonInterface) => {
      const current: PersonEntry[] = form.getValues(id) ?? [];
      const isFirst = current.length === 0;
      const entry: PersonEntry = {
        id: person.id,
        display_name: [person.title, person.first_name, person.last_name].filter(Boolean).join(" "),
        role: person.role || undefined,
        is_primary: isFirst,
      };
      form.setValue(id, [...current, entry], { shouldDirty: true });
      setOpen(false);
    },
    [form, id],
  );

  const removePerson = useCallback(
    (personId: string) => {
      const current: PersonEntry[] = form.getValues(id) ?? [];
      const removed = current.find((p) => p.id === personId);
      let next = current.filter((p) => p.id !== personId);
      if (removed?.is_primary && next.length > 0) {
        next = next.map((p, i) => ({ ...p, is_primary: i === 0 }));
      }
      form.setValue(id, next, { shouldDirty: true });
    },
    [form, id],
  );

  const handlePrimaryChange = useCallback(
    (selectedId: string) => {
      const current: PersonEntry[] = form.getValues(id) ?? [];
      const updated = current.map((p) => ({ ...p, is_primary: p.id === selectedId }));
      form.setValue(id, updated, { shouldDirty: true });
    },
    [form, id],
  );

  const primaryId = persons.find((p: PersonEntry) => p.is_primary)?.id ?? "";

  // Disabled state
  if (!accountId) {
    return (
      <div className="flex flex-col gap-y-2">
        <div className="bg-muted/50 text-muted-foreground rounded-md border border-dashed p-4 text-center text-sm">
          {t("features.opportunity.wizard.select_account_first")}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-y-3">
      {/* Selector row — matches AccountSelector layout */}
      <div className="flex items-end gap-x-2">
        <div className="flex-1">
          <Popover open={open} onOpenChange={setOpen} modal>
            <PopoverTrigger className="w-full">
              <div className="bg-input/20 dark:bg-input/30 border-input text-muted-foreground flex h-7 w-full items-center rounded-md border px-2 text-sm md:text-xs/relaxed">
                <SearchIcon className="mr-2 h-3 w-3 shrink-0" />
                {t("features.opportunity.wizard.add_person")}
              </div>
            </PopoverTrigger>
            <PopoverContent className="w-(--anchor-width) p-0" align="start">
              <Command shouldFilter={false}>
                <div className="relative mb-2 w-full">
                  <SearchIcon className="text-muted-foreground absolute top-2.5 left-2.5 h-4 w-4" />
                  <Input
                    placeholder={t("generic.search.placeholder", { type: t("entities.persons", { count: 1 }) })}
                    type="text"
                    className="w-full pr-8 pl-8"
                    onChange={(e) => setSearchTerm(e.target.value)}
                    value={searchTerm}
                  />
                  {isSearching ? (
                    <RefreshCwIcon className="text-muted-foreground absolute top-2.5 right-2.5 h-4 w-4 animate-spin" />
                  ) : searchTerm ? (
                    <XIcon
                      className="absolute top-2.5 right-2.5 h-4 w-4 cursor-pointer"
                      onClick={() => setSearchTerm("")}
                    />
                  ) : null}
                </div>
                <CommandList>
                  {!isSearching && filteredResults.length === 0 && (
                    <CommandEmpty>{t("generic.search.no_results")}</CommandEmpty>
                  )}
                  {!isSearching && filteredResults.length > 0 && (
                    <CommandGroup>
                      {filteredResults.map((person) => (
                        <CommandItem
                          key={person.id}
                          value={person.id}
                          onSelect={() => addPerson(person)}
                          className="hover:bg-muted data-selected:hover:bg-muted cursor-pointer bg-transparent data-selected:bg-transparent"
                        >
                          <div className="flex flex-col">
                            <span>{[person.title, person.first_name, person.last_name].filter(Boolean).join(" ")}</span>
                            {person.role && <span className="text-muted-foreground text-xs">{person.role}</span>}
                          </div>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>
        {onCreateNew && (
          <Button type="button" variant="outline" size="sm" onClick={onCreateNew}>
            {t("features.person.wizard.create_new")}
          </Button>
        )}
      </div>

      {/* Person cards */}
      {persons.length > 0 && (
        <RadioGroup value={primaryId} onValueChange={handlePrimaryChange} className="flex flex-col gap-y-2">
          {persons.map((person: PersonEntry) => (
            <div key={person.id} className="bg-muted/50 flex items-center gap-x-4 rounded-lg border p-4">
              <div className="flex min-w-0 flex-1 flex-col gap-y-1">
                <span className="font-semibold">{person.display_name}</span>
                {person.role && <span className="text-muted-foreground text-sm">{person.role}</span>}
              </div>
              {persons.length > 1 && (
                <label className="text-muted-foreground flex shrink-0 items-center gap-x-1.5 text-xs">
                  <RadioGroupItem value={person.id} />
                  {t("features.opportunity.wizard.primary_contact")}
                </label>
              )}
              <button
                type="button"
                className="text-muted-foreground hover:text-destructive shrink-0 p-1"
                onClick={() => removePerson(person.id)}
              >
                <Trash2Icon className="size-4" />
              </button>
            </div>
          ))}
        </RadioGroup>
      )}

      {/* Form error message */}
      {form.formState.errors[id] && (
        <p className="text-destructive text-xs">{form.formState.errors[id]?.message as string}</p>
      )}
    </div>
  );
}
