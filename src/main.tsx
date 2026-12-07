import { StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import './style.css';
import { MainRouter } from '@/MainRouter';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { initMobileDragDrop } from '@/utils/pc/pcDragDropUtils';
import OBR from '@owlbear-rodeo/sdk';

interface WindowWithReactRoot extends Window {
    __REACT_ROOT__?: Root;
    OBR?: typeof OBR;
}

if (typeof window !== 'undefined') {
    (window as WindowWithReactRoot).OBR = OBR;
}

initMobileDragDrop();

const container = document.getElementById('root')!;
const win = window as WindowWithReactRoot;

if (!win.__REACT_ROOT__) {
    win.__REACT_ROOT__ = createRoot(container);
}

win.__REACT_ROOT__.render(
    <StrictMode>
        <ErrorBoundary>
            <MainRouter />
        </ErrorBoundary>
    </StrictMode>
);
