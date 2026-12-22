import { ActionIcon } from '@mantine/core';
import { IconExternalLink } from '@tabler/icons-react';

interface ButtonOpenProps {
    onClick: () => void;
}

export const ButtonOpen = ({ onClick }: ButtonOpenProps) => (
    <ActionIcon variant="subtle" size="sm" color="gray" onClick={onClick}>
        <IconExternalLink size={16} />
    </ActionIcon>
);
