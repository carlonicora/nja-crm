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
import { PipelineStageInterface } from "../../data/PipelineStageInterface";
import { PipelineStageService } from "../../data/PipelineStageService";
import { sortPipelineStages } from "../../data/PipelineStageSort";
import { DataListRetriever, useDataListRetriever } from "@carlonicora/nextjs-jsonapi/client";
import { useDebounce } from "@carlonicora/nextjs-jsonapi/client";

import { CircleX, RefreshCwIcon, SearchIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CrmModules } from "../../../crm.registry";

type AutoSelectState = "pending" | "done";

type PipelineStageSelectorProps = {
  id: string;
  form: any;
  label?: string;
  placeholder?: string;
  onChange?: (pipelineStage?: PipelineStageInterface) => void;
  isRequired?: boolean;
  pipelineId?: string;
};

export default function PipelineStageSelector({
  id,
  form,
  label,
  placeholder,
  onChange,
  isRequired = false,
  pipelineId,
}: PipelineStageSelectorProps) {
  const t = useTranslations();

  const [open, setOpen] = useState<boolean>(false);

  const searchTermRef = useRef<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");

  const [isSearching, setIsSearching] = useState<boolean>(false);

  const data: DataListRetriever<PipelineStageInterface> = useDataListRetriever({
    retriever: (params) => {
      if (pipelineId) {
        return PipelineStageService.findManyByPipeline({ ...params, pipelineId });
      }
      return PipelineStageService.findMany(params);
    },
    retrieverParams: { pipelineId },
    module: CrmModules.PipelineStage,
  });

  const [autoSelectState, setAutoSelectState] = useState<AutoSelectState>("pending");

  // Sort stages: by percentage ascending, is_lost last
  const sortedData = useMemo(() => {
    if (!data.data || data.data.length === 0) return [];
    return sortPipelineStages(data.data as PipelineStageInterface[]);
  }, [data.data]);

  useEffect(() => {
    searchTermRef.current = "";
    setSearchTerm("");
    setAutoSelectState("pending");
  }, [pipelineId]);

  // Auto-select first stage (lowest %, non-lost) when data loads
  useEffect(() => {
    if (autoSelectState !== "pending") return;
    if (sortedData.length === 0) return;

    // Skip auto-select if form already has a value for this field
    const currentValue = form.getValues(id);
    if (!currentValue?.id) {
      // Not a user pick: set the value but leave the list as it is, or a list the user just opened snaps shut.
      setPipelineStage(sortedData[0], { auto: true });
    }
    setAutoSelectState("done");
  }, [sortedData, autoSelectState]);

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

  const setPipelineStage = (pipelineStage?: PipelineStageInterface, options?: { auto?: boolean }) => {
    if (onChange) onChange(pipelineStage);
    if (!pipelineStage) {
      form.setValue(id, undefined, { shouldDirty: true });
      setOpen(false);
      return;
    }

    // An automatic pick is not the user's change: it leaves the form clean, so opening an editor does not count as an edit.
    form.setValue(id, { id: pipelineStage.id, name: pipelineStage.name }, { shouldDirty: !options?.auto });
    if (options?.auto) return;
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
              <PopoverTrigger className="w-full">
                <div className="flex w-full flex-row items-center justify-start rounded-md">
                  {field.value ? (
                    <div className="bg-input/20 dark:bg-input/30 border-input flex h-7 w-full flex-row items-center justify-start rounded-md border px-2 py-0.5 text-sm md:text-xs/relaxed">
                      <span>{field.value?.name ?? ""}</span>
                    </div>
                  ) : (
                    <div className="bg-input/20 dark:bg-input/30 border-input text-muted-foreground flex h-7 w-full flex-row items-center justify-start rounded-md border px-2 py-0.5 text-sm md:text-xs/relaxed">
                      {placeholder ??
                        t(`generic.search.placeholder`, { type: t(`entities.pipelinestages`, { count: 1 }) })}
                    </div>
                  )}
                </div>
              </PopoverTrigger>
              {field.value && (
                <CircleX
                  className="text-muted hover:text-destructive ml-2 h-4 w-4 shrink-0 cursor-pointer"
                  onClick={() => setPipelineStage()}
                />
              )}
            </div>
            <PopoverContent align="start" className="w-(--anchor-width)">
              <Command shouldFilter={false}>
                <div className="relative mb-2 w-full">
                  <SearchIcon className="text-muted-foreground absolute top-2.5 left-2.5 h-4 w-4" />
                  <Input
                    placeholder={t(`generic.search.placeholder`, { type: t(`entities.pipelinestages`, { count: 1 }) })}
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
                  {sortedData.length > 0 &&
                    sortedData.map((pipelineStage: PipelineStageInterface) => (
                      <CommandItem
                        className="cursor-pointer hover:bg-muted data-selected:hover:bg-muted bg-transparent data-selected:bg-transparent"
                        key={pipelineStage.id}
                        onSelect={() => setPipelineStage(pipelineStage)}
                      >
                        {pipelineStage.name}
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
