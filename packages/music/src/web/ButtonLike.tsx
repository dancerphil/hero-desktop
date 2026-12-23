import { ActionIcon } from '@mantine/core';
import { IconHeart, IconHeartFilled } from '@tabler/icons-react';

interface ButtonLikeProps {
    liked: boolean;
    onClick: () => void;
}

export const ButtonLike = ({ liked, onClick }: ButtonLikeProps) => (
    <ActionIcon variant="subtle" size="md" color={liked ? 'red' : 'gray'} onClick={onClick}>
        {liked ? <IconHeartFilled size={16} /> : <IconHeart size={16} />}
    </ActionIcon>
);
