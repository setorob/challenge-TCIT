import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from './store'; // type-only: no runtime import cycle with features

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
