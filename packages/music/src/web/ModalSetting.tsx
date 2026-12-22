import { useEffect, useState } from 'react';
import { Button, Group, Modal, Slider, Stack, Text } from '@mantine/core';
import type { MusicRoamConfig } from '../shared/music';
import { apiGetSetting, apiPutSetting } from './api';

interface ModalSettingProps {
    opened: boolean;
    onClose: () => void;
}

interface SliderFieldProps {
    label: string;
    value: number;
    min: number;
    max: number;
    step: number;
    onChange: (value: number) => void;
}

const SliderField = ({ label, value, min, max, step, onChange }: SliderFieldProps) => (
    <Stack gap={4}>
        <Group justify="space-between">
            <Text size="sm">{label}</Text>
            <Text size="sm" c="dimmed">{value}</Text>
        </Group>
        <Slider value={value} min={min} max={max} step={step} onChange={onChange} />
    </Stack>
);

export const ModalSetting = ({ opened, onClose }: ModalSettingProps) => {
    const [draft, setDraft] = useState<MusicRoamConfig>();

    useEffect(() => {
        if (opened) void apiGetSetting().then(setDraft);
    }, [opened]);

    const patch = (update: Partial<MusicRoamConfig>) => setDraft(current => current && { ...current, ...update });

    const patchWeight = (key: keyof MusicRoamConfig['weights'], value: number) => {
        setDraft(current => current && { ...current, weights: { ...current.weights, [key]: value } });
    };

    const save = async () => {
        if (!draft) return;
        await apiPutSetting(draft);
        onClose();
    };

    return (
        <Modal opened={opened} onClose={onClose} title="漫游设置" size="md" centered>
            {draft && (
                <Stack>
                    <SliderField label="探索率" value={draft.exploration} min={0} max={1} step={0.05} onChange={exploration => patch({ exploration })} />
                    <SliderField label="口味半衰期（天）" value={draft.halfLifeDays} min={1} max={180} step={1} onChange={halfLifeDays => patch({ halfLifeDays })} />
                    <SliderField label="早期跳过判定（秒）" value={draft.earlySkipSeconds} min={5} max={120} step={5} onChange={earlySkipSeconds => patch({ earlySkipSeconds })} />
                    <SliderField label="收藏权重" value={draft.weights.like} min={0} max={10} step={0.5} onChange={value => patchWeight('like', value)} />
                    <SliderField label="播完权重" value={draft.weights.complete} min={0} max={5} step={0.5} onChange={value => patchWeight('complete', value)} />
                    <SliderField label="早期跳过权重" value={draft.weights.earlySkip} min={-10} max={0} step={0.5} onChange={value => patchWeight('earlySkip', value)} />
                    <SliderField label="后段跳过权重" value={draft.weights.lateSkip} min={-5} max={0} step={0.5} onChange={value => patchWeight('lateSkip', value)} />
                    <Button onClick={() => void save()}>保存</Button>
                </Stack>
            )}
        </Modal>
    );
};
